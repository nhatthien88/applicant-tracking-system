package com.tnt.hire_vn.resume.service;

import com.tnt.hire_vn.common.ai.gemini.config.GeminiProperties;
import com.tnt.hire_vn.common.ai.resume.ResumeExtractionResult;
import com.tnt.hire_vn.common.exception.ResourceNotFoundException;
import com.tnt.hire_vn.resume.entity.ParsedResume;
import com.tnt.hire_vn.resume.entity.Resume;
import com.tnt.hire_vn.resume.entity.ResumeParseJob;
import com.tnt.hire_vn.resume.enums.ParsingStatus;
import com.tnt.hire_vn.resume.enums.ResumeParseJobErrorCode;
import com.tnt.hire_vn.resume.enums.ResumeParseJobStatus;
import com.tnt.hire_vn.resume.mapper.ResumeExtractionResultMapper;
import com.tnt.hire_vn.resume.repository.ParsedResumeRepository;
import com.tnt.hire_vn.resume.repository.ResumeParseJobRepository;
import com.tnt.hire_vn.resume.repository.ResumeRepository;
import com.tnt.hire_vn.user.entity.User;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ResumeParseJobService {

    private static final String AI_PROVIDER = "GEMINI";
    private static final String PROMPT_VERSION = "resume-extraction-v1";

    private final ResumeParseJobRepository resumeParseJobRepository;
    private final GeminiProperties geminiProperties;
    private final Clock clock;
    private final ResumeRepository resumeRepository;
    private final ParsedResumeRepository parsedResumeRepository;
    private final ResumeExtractionResultMapper resumeExtractionResultMapper;

    /**
     * Creates the first queued parsing task for a persisted resume.
     *
     * @param resume persisted resume that requires AI extraction
     * @param requestedBy user who requested this parsing operation
     */
    @Transactional
    public void enqueueInitialJob(Resume resume, User requestedBy) {
        // BR-02: The uploaded resume is queued for structured extraction.
        ResumeParseJob parseJob =
                ResumeParseJob.builder()
                        .resume(resume)
                        .requestedBy(requestedBy)
                        .attemptNumber(1)
                        .status(ResumeParseJobStatus.QUEUED)
                        .aiProvider(AI_PROVIDER)
                        .aiModel(geminiProperties.model())
                        .promptVersion(PROMPT_VERSION)
                        .build();
        resumeParseJobRepository.save(parseJob);
    }

    /**
     * Claims the oldest queued resume parsing job for one worker.
     *
     * @return the claimed job ID, or empty when no queued job is available
     */
    @Transactional
    public Optional<Long> claimNextQueuedJob() {
        return resumeParseJobRepository
                .findNextJobsForUpdate(ResumeParseJobStatus.QUEUED, PageRequest.of(0, 1))
                .stream()
                .findFirst()
                .map(
                        parseJob -> {
                            // BR-02: Only one worker may process a queued resume parsing job.
                            parseJob.setStatus(ResumeParseJobStatus.PROCESSING);
                            parseJob.setStartedAt(clock.instant());

                            return parseJob.getId();
                        });
    }

    /**
     * Persists a successful AI extraction and completes its parsing job atomically.
     *
     * @param parseJobId ID of the parsing job being completed
     * @param rawText text extracted from the stored PDF
     * @param extractionResult structured result returned by the AI provider
     * @return true when the result was persisted; false when the job was invalidated
     * @throws ResourceNotFoundException when the parsing job or resume does not exist
     */
    @Transactional
    public boolean completeSuccessfully(
            Long parseJobId, String rawText, ResumeExtractionResult extractionResult) {
        Long resumeId =
                resumeParseJobRepository
                        .findResumeIdByJobId(parseJobId)
                        .orElseThrow(
                                () ->
                                        new ResourceNotFoundException(
                                                "Resume parsing job", parseJobId));

        Resume resume =
                resumeRepository
                        .findByIdForUpdate(resumeId)
                        .orElseThrow(() -> new ResourceNotFoundException("Resume", resumeId));

        ResumeParseJob parseJob =
                resumeParseJobRepository
                        .findByIdWithResumeForUpdate(parseJobId)
                        .orElseThrow(
                                () ->
                                        new ResourceNotFoundException(
                                                "Resume parsing job", parseJobId));

        Instant completedAt = clock.instant();

        if (parseJob.getStatus() != ResumeParseJobStatus.PROCESSING) {
            return false;
        }

        if (resume.getDeletedAt() != null) {
            parseJob.setStatus(ResumeParseJobStatus.FAILED);
            parseJob.setErrorCode(ResumeParseJobErrorCode.RESUME_DELETED.name());
            parseJob.setCompletedAt(completedAt);
            return false;
        }

        if (parsedResumeRepository.existsByResume_Id(resumeId)) {
            parseJob.setStatus(ResumeParseJobStatus.FAILED);
            parseJob.setErrorCode(ResumeParseJobErrorCode.PARSED_RESUME_ALREADY_EXISTS.name());
            parseJob.setCompletedAt(completedAt);

            // Existing structured data remains valid; do not overwrite HR-reviewed data.
            resume.setParsingStatus(ParsingStatus.SUCCESS);
            resume.setParsingError(null);
            return false;
        }

        ParsedResume parsedResume =
                resumeExtractionResultMapper.toParsedResume(
                        parseJob, rawText, extractionResult, completedAt);

        parsedResumeRepository.save(parsedResume);

        // BR-02: A resume succeeds only after structured extraction is persisted.
        parseJob.setStatus(ResumeParseJobStatus.SUCCEEDED);
        parseJob.setCompletedAt(completedAt);
        parseJob.setErrorCode(null);

        resume.setParsingStatus(ParsingStatus.SUCCESS);
        resume.setParsingError(null);

        return true;
    }

    /**
     * Marks a processing job and its active resume as failed atomically.
     *
     * @param parseJobId ID of the parsing job being completed as failed
     * @param errorCode stable code identifying the failed processing stage
     * @return true when the failure was recorded; false when the job was invalidated
     * @throws ResourceNotFoundException when the parsing job or resume does not exist
     */
    @Transactional
    public boolean completeFailed(Long parseJobId, ResumeParseJobErrorCode errorCode) {
        Long resumeId =
                resumeParseJobRepository
                        .findResumeIdByJobId(parseJobId)
                        .orElseThrow(
                                () ->
                                        new ResourceNotFoundException(
                                                "Resume parsing job", parseJobId));

        Resume resume =
                resumeRepository
                        .findByIdForUpdate(resumeId)
                        .orElseThrow(() -> new ResourceNotFoundException("Resume", resumeId));

        ResumeParseJob parseJob =
                resumeParseJobRepository
                        .findByIdWithResumeForUpdate(parseJobId)
                        .orElseThrow(
                                () ->
                                        new ResourceNotFoundException(
                                                "Resume parsing job", parseJobId));

        if (parseJob.getStatus() != ResumeParseJobStatus.PROCESSING) {
            return false;
        }

        Instant completedAt = clock.instant();

        parseJob.setStatus(ResumeParseJobStatus.FAILED);
        parseJob.setErrorCode(errorCode.name());
        parseJob.setCompletedAt(completedAt);

        if (resume.getDeletedAt() == null) {
            resume.setParsingStatus(ParsingStatus.FAILED);
            resume.setParsingError(errorCode.name());
        }

        return true;
    }
}
