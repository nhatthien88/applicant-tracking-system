package com.tnt.hire_vn.resume.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.tnt.hire_vn.common.audit.service.AuditLogService;
import com.tnt.hire_vn.common.exception.BadRequestException;
import com.tnt.hire_vn.common.exception.ResourceNotFoundException;
import com.tnt.hire_vn.resume.entity.Resume;
import com.tnt.hire_vn.resume.entity.ResumeParseJob;
import com.tnt.hire_vn.resume.enums.ParsingStatus;
import com.tnt.hire_vn.resume.enums.ResumeParseJobErrorCode;
import com.tnt.hire_vn.resume.enums.ResumeParseJobStatus;
import com.tnt.hire_vn.resume.repository.ResumeParseJobRepository;
import com.tnt.hire_vn.resume.repository.ResumeRepository;
import com.tnt.hire_vn.storage.StorageService;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.multipart.MultipartFile;

@ExtendWith(MockitoExtension.class)
class ResumeServiceTest {
    @Mock private ResumeRepository resumeRepository;
    @Mock private UserRepository userRepository;
    @Mock private StorageService storageService;
    @Mock private ResumeParseJobService resumeParseJobService;
    @Mock private ResumeParseJobRepository resumeParseJobRepository;
    @Mock private AuditLogService auditLogService;
    @Mock private Clock clock;

    @InjectMocks private ResumeService resumeService;

    private User createCandidate(Long candidateId) {
        User candidate =
                User.builder()
                        .email("candidate@example.com")
                        .passwordHash("hashed-password")
                        .role(UserRole.CANDIDATE)
                        .isActive(true)
                        .build();
        candidate.setId(candidateId);
        return candidate;
    }

    private MultipartFile createValidPdfFile() {
        return new MockMultipartFile(
                "file", "resume.pdf", "application/pdf", "sample resume".getBytes());
    }

    @Test
    void uploadResume_withMissingCandidate_shouldThrowNotFoundException() {
        // Arrange
        Long candidateId = 1L;
        MultipartFile file = createValidPdfFile();

        when(userRepository.findById(candidateId)).thenReturn(Optional.empty());

        // Act
        ResourceNotFoundException exception =
                assertThrows(
                        ResourceNotFoundException.class,
                        () -> resumeService.uploadResume(candidateId, file));

        // Assert
        assertEquals("candidate not found with id: 1", exception.getMessage());
        verify(userRepository).findById(candidateId);
        verifyNoInteractions(
                resumeRepository,
                storageService,
                resumeParseJobService,
                resumeParseJobRepository,
                auditLogService);
    }

    @Test
    void deleteResume_withActiveOwnedResume_shouldSoftDeleteAndFailActiveParseJobs() {
        // Arrange
        Long candidateId = 1L;
        Long resumeId = 10L;

        User candidate = createCandidate(candidateId);

        Resume resume =
                Resume.builder()
                        .candidate(candidate)
                        .filePath("resumes/1/resume.pdf")
                        .fileName("resume.pdf")
                        .fileType("PDF")
                        .fileSize(1024L)
                        .build();
        resume.setId(resumeId);

        ResumeParseJob parseJob =
                ResumeParseJob.builder()
                        .resume(resume)
                        .requestedBy(candidate)
                        .attemptNumber(1)
                        .status(ResumeParseJobStatus.QUEUED)
                        .aiProvider("GEMINI")
                        .aiModel("gemini-test")
                        .promptVersion("resume-extraction-v1")
                        .build();

        List<ResumeParseJob> activeParseJobs = List.of(parseJob);

        Instant deletedAt = Instant.parse("2026-08-31T03:00:00Z");

        when(clock.instant()).thenReturn(deletedAt);

        when(resumeRepository.findActiveOwnedByIdForUpdate(resumeId, candidateId))
                .thenReturn(Optional.of(resume));
        when(resumeParseJobRepository.findByResume_IdAndStatusIn(eq(resumeId), any()))
                .thenReturn(activeParseJobs);

        // Act
        resumeService.deleteResume(candidateId, resumeId);

        // Assert
        assertEquals(deletedAt, resume.getDeletedAt());
        assertEquals(ParsingStatus.FAILED, resume.getParsingStatus());
        assertEquals(ResumeParseJobErrorCode.RESUME_DELETED.name(), resume.getParsingError());

        assertEquals(ResumeParseJobStatus.FAILED, parseJob.getStatus());
        assertEquals(ResumeParseJobErrorCode.RESUME_DELETED.name(), parseJob.getErrorCode());
        assertEquals(deletedAt, parseJob.getCompletedAt());

        verify(resumeParseJobRepository).saveAll(activeParseJobs);
        verify(resumeRepository).save(resume);
        verify(auditLogService).recordResumeSoftDeletion(candidate, resumeId, deletedAt, 1);

        verifyNoInteractions(storageService);
        verify(resumeRepository, never()).delete(any(Resume.class));
    }

    @Test
    void deleteResume_withMissingOrDeletedResume_shouldThrowNotFound() {
        // Arrange
        Long candidateId = 1L;
        Long resumeId = 10L;

        when(resumeRepository.findActiveOwnedByIdForUpdate(resumeId, candidateId))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> resumeService.deleteResume(candidateId, resumeId));

        verifyNoInteractions(resumeParseJobRepository, auditLogService, storageService);
        verify(resumeRepository, never()).save(any(Resume.class));
    }

    @Test
    void retryResumeParsing_withOwnedFailedResume_shouldQueueRetryAndWriteAudit() {
        // Arrange
        Long candidateId = 1L;
        Long resumeId = 10L;
        User candidate = createCandidate(candidateId);
        Resume resume =
                Resume.builder()
                        .candidate(candidate)
                        .filePath("resumes/1/resume.pdf")
                        .fileName("resume.pdf")
                        .fileType("PDF")
                        .fileSize(1024L)
                        .parsingStatus(ParsingStatus.FAILED)
                        .parsingError(ResumeParseJobErrorCode.INVALID_EXTRACTED_TEXT.name())
                        .build();
        resume.setId(resumeId);
        ResumeParseJob retryJob = ResumeParseJob.builder().resume(resume).attemptNumber(2).build();

        when(resumeRepository.findActiveOwnedByIdForUpdate(resumeId, candidateId))
                .thenReturn(Optional.of(resume));
        when(resumeParseJobService.enqueueRetryJob(resume, candidate)).thenReturn(retryJob);

        // Act
        var response = resumeService.retryResumeParsing(candidateId, resumeId);

        // Assert
        verify(auditLogService)
                .recordResumeParsingRetry(
                        candidate,
                        resumeId,
                        1,
                        2,
                        ResumeParseJobErrorCode.INVALID_EXTRACTED_TEXT.name());
        assertEquals(resumeId, response.id());
        verifyNoInteractions(storageService, resumeParseJobRepository);
    }

    @Test
    void uploadResume_whenCandidateHasThreeActiveResumes_shouldThrowBadRequestException() {
        // Arrange
        Long candidateId = 1L;
        User candidate = createCandidate(candidateId);
        MultipartFile file = createValidPdfFile();

        when(userRepository.findById(candidateId)).thenReturn(Optional.of(candidate));
        when(resumeRepository.countByCandidate_IdAndDeletedAtIsNull(candidateId)).thenReturn(3L);

        // Act
        BadRequestException exception =
                assertThrows(
                        BadRequestException.class,
                        () -> resumeService.uploadResume(candidateId, file));

        // Assert
        assertEquals("Candidate can upload up to 3 resumes", exception.getMessage());

        verify(resumeRepository).countByCandidate_IdAndDeletedAtIsNull(candidateId);
        verify(resumeRepository, never()).save(any(Resume.class));
        verifyNoInteractions(
                storageService, resumeParseJobService, resumeParseJobRepository, auditLogService);
    }

    @Test
    void uploadResume_withEmptyFile_shouldThrowBadRequestException() {
        // Arrange
        Long candidateId = 1L;
        User candidate = createCandidate(candidateId);

        MultipartFile emptyFile =
                new MockMultipartFile("file", "resume.pdf", "application/pdf", new byte[0]);

        when(userRepository.findById(candidateId)).thenReturn(Optional.of(candidate));
        when(resumeRepository.countByCandidate_IdAndDeletedAtIsNull(candidateId)).thenReturn(0L);

        // Act
        BadRequestException exception =
                assertThrows(
                        BadRequestException.class,
                        () -> resumeService.uploadResume(candidateId, emptyFile));

        // Assert
        assertEquals("Resume is required", exception.getMessage());
        verify(resumeRepository, never()).save(any(Resume.class));
        verifyNoInteractions(
                storageService, resumeParseJobService, resumeParseJobRepository, auditLogService);
    }

    @Test
    void uploadResume_withFileLargerThanFiveMb_shouldThrowBadRequestException() {
        // Arrange
        Long candidateId = 1L;
        User candidate = createCandidate(candidateId);
        long oversizedFileSize = 5 * 1024 * 1024 + 1L;

        MultipartFile oversizedFile = mock(MultipartFile.class);
        when(oversizedFile.isEmpty()).thenReturn(false);
        when(oversizedFile.getSize()).thenReturn(oversizedFileSize);

        when(userRepository.findById(candidateId)).thenReturn(Optional.of(candidate));
        when(resumeRepository.countByCandidate_IdAndDeletedAtIsNull(candidateId)).thenReturn(0L);

        // Act
        BadRequestException exception =
                assertThrows(
                        BadRequestException.class,
                        () -> resumeService.uploadResume(candidateId, oversizedFile));

        // Assert
        assertEquals("Resume file must not exceed 5MB", exception.getMessage());
        verify(resumeRepository, never()).save(any(Resume.class));
        verifyNoInteractions(
                storageService, resumeParseJobService, resumeParseJobRepository, auditLogService);
    }

    @Test
    void uploadResume_withNonPdfFileName_shouldThrowBadRequestException() {
        // Arrange
        Long candidateId = 1L;
        User candidate = createCandidate(candidateId);

        MultipartFile wordFile =
                new MockMultipartFile(
                        "file", "resume.docx", "application/pdf", "sample resume".getBytes());

        when(userRepository.findById(candidateId)).thenReturn(Optional.of(candidate));
        when(resumeRepository.countByCandidate_IdAndDeletedAtIsNull(candidateId)).thenReturn(0L);

        // Act
        BadRequestException exception =
                assertThrows(
                        BadRequestException.class,
                        () -> resumeService.uploadResume(candidateId, wordFile));

        // Assert
        assertEquals("Only PDF resume files are allowed", exception.getMessage());
        verify(resumeRepository, never()).save(any(Resume.class));
        verifyNoInteractions(
                storageService, resumeParseJobService, resumeParseJobRepository, auditLogService);
    }

    @Test
    void uploadResume_withInvalidContentType_shouldThrowBadRequestException() {
        // Arrange
        Long candidateId = 1L;
        User candidate = createCandidate(candidateId);

        MultipartFile invalidMimeFile =
                new MockMultipartFile(
                        "file", "resume.pdf", "text/plain", "sample resume".getBytes());

        when(userRepository.findById(candidateId)).thenReturn(Optional.of(candidate));
        when(resumeRepository.countByCandidate_IdAndDeletedAtIsNull(candidateId)).thenReturn(0L);

        // Act
        BadRequestException exception =
                assertThrows(
                        BadRequestException.class,
                        () -> resumeService.uploadResume(candidateId, invalidMimeFile));

        // Assert
        assertEquals("Only PDF resume files are allowed", exception.getMessage());
        verify(resumeRepository, never()).save(any(Resume.class));
        verifyNoInteractions(
                storageService, resumeParseJobService, resumeParseJobRepository, auditLogService);
    }

    @Test
    void uploadResume_withValidPdf_shouldStoreResumeAndEnqueueParseJob() {
        // Arrange
        Long candidateId = 1L;
        Long resumeId = 10L;
        User candidate = createCandidate(candidateId);
        MultipartFile file = createValidPdfFile();
        String storedFilePath = "resumes/1/generated-resume.pdf";

        when(userRepository.findById(candidateId)).thenReturn(Optional.of(candidate));
        when(resumeRepository.countByCandidate_IdAndDeletedAtIsNull(candidateId)).thenReturn(0L);
        when(storageService.upload(
                        startsWith("resumes/" + candidateId + "/"),
                        any(),
                        eq(file.getSize()),
                        eq("application/pdf")))
                .thenReturn(storedFilePath);
        when(resumeRepository.save(any(Resume.class)))
                .thenAnswer(
                        invocation -> {
                            Resume resume = invocation.getArgument(0);
                            resume.setId(resumeId);
                            return resume;
                        });

        // Act
        var response = resumeService.uploadResume(candidateId, file);

        // Assert
        ArgumentCaptor<Resume> resumeCaptor = ArgumentCaptor.forClass(Resume.class);
        verify(resumeRepository).save(resumeCaptor.capture());

        Resume savedResume = resumeCaptor.getValue();
        assertEquals(candidate, savedResume.getCandidate());
        assertEquals(storedFilePath, savedResume.getFilePath());
        assertEquals("resume.pdf", savedResume.getFileName());
        assertEquals("PDF", savedResume.getFileType());
        assertEquals(file.getSize(), savedResume.getFileSize());
        assertEquals(ParsingStatus.PENDING, savedResume.getParsingStatus());

        verify(resumeParseJobService).enqueueInitialJob(savedResume, candidate);

        assertEquals(resumeId, response.id());
        assertEquals(candidateId, response.candidateId());
        assertEquals(storedFilePath, response.filePath());
        assertEquals("resume.pdf", response.fileName());
        assertEquals(ParsingStatus.PENDING, response.parsingStatus());

        verifyNoInteractions(resumeParseJobRepository, auditLogService);
    }

    @Test
    void uploadResume_whenDatabaseWriteFails_shouldDeleteStoredObject() {
        // Arrange
        Long candidateId = 1L;
        User candidate = createCandidate(candidateId);
        MultipartFile file = createValidPdfFile();
        String storedFilePath = "resumes/1/generated-resume.pdf";
        when(userRepository.findById(candidateId)).thenReturn(Optional.of(candidate));
        when(resumeRepository.countByCandidate_IdAndDeletedAtIsNull(candidateId)).thenReturn(0L);
        when(storageService.upload(anyString(), any(), eq(file.getSize()), eq("application/pdf")))
                .thenReturn(storedFilePath);
        when(resumeRepository.save(any(Resume.class)))
                .thenThrow(new IllegalStateException("Database down"));

        // Act / Assert
        assertThrows(
                IllegalStateException.class, () -> resumeService.uploadResume(candidateId, file));

        verify(storageService).delete(storedFilePath);
    }

    @Test
    void getResumes_shouldReturnActiveResumesForCandidate() {
        // Arrange
        Long candidateId = 1L;
        Long resumeId = 10L;
        User candidate = createCandidate(candidateId);

        Resume resume =
                Resume.builder()
                        .candidate(candidate)
                        .filePath("resumes/1/resume.pdf")
                        .fileName("resume.pdf")
                        .fileType("PDF")
                        .fileSize(1024L)
                        .build();
        resume.setId(resumeId);

        when(resumeRepository.findByCandidate_IdAndDeletedAtIsNullOrderByCreatedAtDesc(candidateId))
                .thenReturn(List.of(resume));

        // Act
        var responses = resumeService.getResumes(candidateId);

        // Assert
        assertEquals(1, responses.size());
        assertEquals(resumeId, responses.getFirst().id());
        assertEquals(candidateId, responses.getFirst().candidateId());
        assertEquals("resume.pdf", responses.getFirst().fileName());
        assertEquals(ParsingStatus.PENDING, responses.getFirst().parsingStatus());

        verify(resumeRepository)
                .findByCandidate_IdAndDeletedAtIsNullOrderByCreatedAtDesc(candidateId);
    }
}
