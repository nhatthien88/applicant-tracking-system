package com.tnt.hire_vn.resume.service;

import com.tnt.hire_vn.common.audit.service.AuditLogService;
import com.tnt.hire_vn.common.exception.BadRequestException;
import com.tnt.hire_vn.common.exception.ResourceNotFoundException;
import com.tnt.hire_vn.resume.dto.response.ResumeResponse;
import com.tnt.hire_vn.resume.entity.Resume;
import com.tnt.hire_vn.resume.entity.ResumeParseJob;
import com.tnt.hire_vn.resume.enums.ParsingStatus;
import com.tnt.hire_vn.resume.enums.ResumeParseJobErrorCode;
import com.tnt.hire_vn.resume.enums.ResumeParseJobStatus;
import com.tnt.hire_vn.resume.repository.ResumeParseJobRepository;
import com.tnt.hire_vn.resume.repository.ResumeRepository;
import com.tnt.hire_vn.storage.StorageService;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.repository.UserRepository;
import java.io.IOException;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
@Slf4j
public class ResumeService {
    private static final long MAX_RESUME_COUNT = 3;
    private static final long MAX_FILE_SIZE = 5 * 1024 * 1024;
    private static final String PDF_CONTENT_TYPE = "application/pdf";
    private static final Set<String> ALLOWED_PDF_CONTENT_TYPES =
            Set.of(PDF_CONTENT_TYPE, "application/x-pdf", "application/octet-stream");
    private static final Set<ResumeParseJobStatus> ACTIVE_PARSE_JOB_STATUSES =
            Set.of(ResumeParseJobStatus.QUEUED, ResumeParseJobStatus.PROCESSING);

    private final ResumeRepository resumeRepository;
    private final UserRepository userRepository;
    private final StorageService storageService;
    private final ResumeParseJobService resumeParseJobService;
    private final ResumeParseJobRepository resumeParseJobRepository;
    private final AuditLogService auditLogService;
    private final Clock clock;

    /**
     * Uploads a PDF resume for a candidate and stores its metadata.
     *
     * @param candidateId candidate user id
     * @param file uploaded PDF resume file
     * @return uploaded resume response
     * @throws ResourceNotFoundException when the candidate does not exist
     * @throws BadRequestException when the file is missing, invalid, too large, or upload limit is
     *     reached
     */
    @Transactional
    public ResumeResponse uploadResume(Long candidateId, MultipartFile file) {
        User candidate =
                userRepository
                        .findById(candidateId)
                        .orElseThrow(() -> new ResourceNotFoundException("candidate", candidateId));

        if (resumeRepository.countByCandidate_IdAndDeletedAtIsNull(candidateId)
                >= MAX_RESUME_COUNT) {
            throw new BadRequestException("Candidate can upload up to 3 resumes");
        }
        validateFile(file);
        String originalFileName = file.getOriginalFilename();
        String fileType = resolveFileType(originalFileName, file.getContentType());
        String objectKey = buildObjectKey(candidateId);
        String filePath = null;
        AtomicBoolean storageObjectDeleted = new AtomicBoolean(false);

        try {
            filePath =
                    storageService.upload(
                            objectKey, file.getInputStream(), file.getSize(), PDF_CONTENT_TYPE);
            scheduleStorageCleanupOnRollback(filePath, storageObjectDeleted);
            Resume resume =
                    Resume.builder()
                            .candidate(candidate)
                            .filePath(filePath)
                            .fileName(originalFileName)
                            .fileType(fileType)
                            .fileSize(file.getSize())
                            .build();
            Resume saveResume = resumeRepository.save(resume);
            resumeParseJobService.enqueueInitialJob(saveResume, candidate);
            return toResumeResponse(saveResume);
        } catch (IOException exception) {
            log.warn(
                    "Resume file read failed: candidateId={}, reason={}",
                    candidateId,
                    exception.getClass().getSimpleName(),
                    exception);
            throw new BadRequestException("Cannot read Resume file");
        } catch (RuntimeException exception) {
            if (filePath != null) {
                deleteStoredObject(filePath, storageObjectDeleted);
            }
            throw exception;
        }
    }

    /**
     * Deletes a resume owned by a candidate.
     *
     * @param candidateId candidate user id
     * @param resumeId resume id to delete
     * @throws ResourceNotFoundException when the resume does not exist or is not owned by the
     *     candidate
     */
    @Transactional
    public void deleteResume(Long candidateId, Long resumeId) {
        // BR-07: Candidate can delete only an active resume that they own.
        Resume resume =
                resumeRepository
                        .findActiveOwnedByIdForUpdate(resumeId, candidateId)
                        .orElseThrow(() -> new ResourceNotFoundException("Resume", resumeId));

        Instant deletedAt = clock.instant();
        List<ResumeParseJob> activeParseJobs =
                resumeParseJobRepository.findByResume_IdAndStatusIn(
                        resumeId, ACTIVE_PARSE_JOB_STATUSES);

        for (ResumeParseJob parseJob : activeParseJobs) {
            parseJob.setStatus(ResumeParseJobStatus.FAILED);
            parseJob.setErrorCode(ResumeParseJobErrorCode.RESUME_DELETED.name());
            parseJob.setCompletedAt(deletedAt);
        }

        resume.setDeletedAt(deletedAt);
        resume.setParsingStatus(ParsingStatus.FAILED);
        resume.setParsingError(ResumeParseJobErrorCode.RESUME_DELETED.name());

        resumeParseJobRepository.saveAll(activeParseJobs);
        resumeRepository.save(resume);
        auditLogService.recordResumeSoftDeletion(
                resume.getCandidate(), resumeId, deletedAt, activeParseJobs.size());

        log.info(
                "Resume soft deleted: resumeId={}, candidateId={}, interruptedJobCount={}",
                resumeId,
                candidateId,
                activeParseJobs.size());
    }

    /**
     * Queues a new structured extraction attempt for an owned resume whose latest attempt failed.
     *
     * @param candidateId candidate user id
     * @param resumeId active resume identifier
     * @return resume response showing its pending parsing status
     * @throws ResourceNotFoundException when the resume does not exist or is not owned by candidate
     */
    @Transactional
    public ResumeResponse retryResumeParsing(Long candidateId, Long resumeId) {
        // BR-02 and SE-06: Only the candidate who owns an active failed resume can retry parsing.
        Resume resume =
                resumeRepository
                        .findActiveOwnedByIdForUpdate(resumeId, candidateId)
                        .orElseThrow(() -> new ResourceNotFoundException("Resume", resumeId));
        String previousErrorCode = resume.getParsingError();
        ResumeParseJob retryJob =
                resumeParseJobService.enqueueRetryJob(resume, resume.getCandidate());

        auditLogService.recordResumeParsingRetry(
                resume.getCandidate(),
                resumeId,
                retryJob.getAttemptNumber() - 1,
                retryJob.getAttemptNumber(),
                previousErrorCode);

        log.info(
                "Resume parsing retry queued: resumeId={}, candidateId={}, attemptNumber={}",
                resumeId,
                candidateId,
                retryJob.getAttemptNumber());
        return toResumeResponse(resume);
    }

    /**
     * Returns resumes uploaded by a candidate, newest first.
     *
     * @param candidateId candidate user id
     * @return uploaded resume responses
     */
    @Transactional(readOnly = true)
    public List<ResumeResponse> getResumes(Long candidateId) {
        // BR-07: Candidate resume list only returns records owned by the current candidate.
        return resumeRepository
                .findByCandidate_IdAndDeletedAtIsNullOrderByCreatedAtDesc(candidateId)
                .stream()
                .map(this::toResumeResponse)
                .toList();
    }

    private void validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Resume is required");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new BadRequestException("Resume file must not exceed 5MB");
        }
        if (file.getOriginalFilename() == null || file.getOriginalFilename().isBlank()) {
            throw new BadRequestException("Resume file name is required");
        }
    }

    private String resolveFileType(String fileName, String contentType) {
        String lowerFileName = fileName == null ? "" : fileName.toLowerCase();
        boolean hasPdfExtension = lowerFileName.endsWith(".pdf");
        boolean hasAllowedPdfContentType =
                contentType != null
                        && ALLOWED_PDF_CONTENT_TYPES.contains(contentType.toLowerCase());

        if (hasPdfExtension && hasAllowedPdfContentType) {
            return "PDF";
        }
        throw new BadRequestException("Only PDF resume files are allowed");
    }

    private String buildObjectKey(Long candidateId) {
        return "resumes/" + candidateId + "/" + UUID.randomUUID() + ".pdf";
    }

    private void scheduleStorageCleanupOnRollback(
            String filePath, AtomicBoolean storageObjectDeleted) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {
                    @Override
                    public void afterCompletion(int status) {
                        if (status == STATUS_ROLLED_BACK) {
                            deleteStoredObject(filePath, storageObjectDeleted);
                        }
                    }
                });
    }

    private void deleteStoredObject(String filePath, AtomicBoolean storageObjectDeleted) {
        if (!storageObjectDeleted.compareAndSet(false, true)) {
            return;
        }
        try {
            storageService.delete(filePath);
        } catch (RuntimeException exception) {
            log.error(
                    "Failed to compensate stored resume object: objectKey={}, reason={}",
                    filePath,
                    exception.getClass().getSimpleName());
        }
    }

    private ResumeResponse toResumeResponse(Resume resume) {
        return new ResumeResponse(
                resume.getId(),
                resume.getCandidate().getId(),
                resume.getFilePath(),
                resume.getFileName(),
                resume.getFileType(),
                resume.getFileSize(),
                resume.getParsingStatus(),
                resume.getCreatedAt(),
                resume.getUpdatedAt());
    }
}
