package com.tnt.hire_vn.resume.service;

import com.tnt.hire_vn.common.exception.BadRequestException;
import com.tnt.hire_vn.common.exception.ResourceNotFoundException;
import com.tnt.hire_vn.resume.entity.Resume;
import com.tnt.hire_vn.resume.repository.ResumeRepository;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Finalizes an uploaded object without holding a database lock during storage I/O. */
@Service
@RequiredArgsConstructor
public class ResumeUploadFinalizer {
    private static final long MAX_RESUME_COUNT = 3;

    private final UserRepository userRepository;
    private final ResumeRepository resumeRepository;
    private final ResumeParseJobService resumeParseJobService;

    @Transactional
    public Resume finalizeUpload(
            Long candidateId,
            String filePath,
            String originalFileName,
            String fileType,
            long fileSize) {
        User candidate =
                userRepository
                        .findByIdForUpdate(candidateId)
                        .orElseThrow(() -> new ResourceNotFoundException("candidate", candidateId));

        if (resumeRepository.countByCandidate_IdAndDeletedAtIsNull(candidateId)
                >= MAX_RESUME_COUNT) {
            throw new BadRequestException("Candidate can upload up to 3 resumes");
        }

        Resume resume =
                Resume.builder()
                        .candidate(candidate)
                        .filePath(filePath)
                        .fileName(originalFileName)
                        .fileType(fileType)
                        .fileSize(fileSize)
                        .build();
        Resume savedResume = resumeRepository.save(resume);
        resumeParseJobService.enqueueInitialJob(savedResume, candidate);
        return savedResume;
    }
}
