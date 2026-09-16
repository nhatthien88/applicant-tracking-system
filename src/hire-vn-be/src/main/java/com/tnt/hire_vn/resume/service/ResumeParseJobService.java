package com.tnt.hire_vn.resume.service;

import com.tnt.hire_vn.common.ai.gemini.config.GeminiProperties;
import com.tnt.hire_vn.common.ai.resume.ResumeExtractionResult;
import com.tnt.hire_vn.common.exception.BadRequestException;
import com.tnt.hire_vn.common.exception.ConflictException;
import com.tnt.hire_vn.common.exception.ResourceNotFoundException;
import com.tnt.hire_vn.resume.config.ResumeParsingBudgetProperties;
import com.tnt.hire_vn.resume.config.ResumeParsingRetryProperties;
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
import java.time.temporal.ChronoUnit;
import java.util.Optional;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ResumeParseJobService {

    private static final String AI_PROVIDER = "GEMINI";
    private static final String PROMPT_VERSION = "resume-extraction-v1";
    private static final Set<ResumeParseJobStatus> ACTIVE_STATUSES =
            Set.of(ResumeParseJobStatus.QUEUED, ResumeParseJobStatus.PROCESSING);

    private final ResumeParseJobRepository resumeParseJobRepository;
    private final GeminiProperties geminiProperties;
    private final Clock clock;
    private final ResumeRepository resumeRepository;
    private final ParsedResumeRepository parsedResumeRepository;
    private final ResumeExtractionResultMapper resumeExtractionResultMapper;
    private final ResumeParsingBudgetProperties resumeParsingBudgetProperties;
    private final ResumeParsingRetryProperties resumeParsingRetryProperties;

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
     * Creates a new attempt for a failed resume extraction without overwriting prior job history.
     *
     * @param resume active resume locked by the caller
     * @param requestedBy candidate who owns the resume and requested the retry
     * @return the newly queued retry job
     * @throws ConflictException when a parse job is active or the resume has structured data
     * @throws BadRequestException when no failed job exists or retry attempts are exhausted
     */
    @Transactional
    public ResumeParseJob enqueueRetryJob(Resume resume, User requestedBy) {
        // BR-02: Each parsing retry is a new auditable attempt; old failures remain immutable.
        if (parsedResumeRepository.existsByResume_Id(resume.getId())) {
            throw new ConflictException("Resume has already been parsed successfully");
        }
        if (!resumeParseJobRepository
                .findByResume_IdAndStatusIn(resume.getId(), ACTIVE_STATUSES)
                .isEmpty()) {
            throw new ConflictException("Resume parsing is already in progress");
        }

        ResumeParseJob latestJob =
                resumeParseJobRepository
                        .findTopByResume_IdOrderByAttemptNumberDesc(resume.getId())
                        .orElseThrow(
                                () ->
                                        new BadRequestException(
                                                "Resume does not have a failed parsing job"));
        if (latestJob.getStatus() != ResumeParseJobStatus.FAILED) {
            throw new ConflictException("Resume parsing is not eligible for retry");
        }
        if (latestJob.getAttemptNumber() >= resumeParsingRetryProperties.maxAttempts()) {
            throw new BadRequestException("Resume parsing retry limit has been reached");
        }

        ResumeParseJob retryJob =
                ResumeParseJob.builder()
                        .resume(resume)
                        .requestedBy(requestedBy)
                        .attemptNumber(latestJob.getAttemptNumber() + 1)
                        .status(ResumeParseJobStatus.QUEUED)
                        .aiProvider(AI_PROVIDER)
                        .aiModel(geminiProperties.model())
                        .promptVersion(PROMPT_VERSION)
                        .build();
        ResumeParseJob savedRetryJob = resumeParseJobRepository.save(retryJob);

        resume.setParsingStatus(ParsingStatus.PENDING);
        resume.setParsingError(null);

        return savedRetryJob;
    }

    /**
     * Claims the oldest queued resume parsing job for one worker.
     *
     * @return the claimed job ID, or empty when no queued job is available
     */
    @Transactional
    public Optional<Long> claimNextQueuedJob() {
        Instant now = clock.instant();
        if (resumeParseJobRepository.countByStartedAtBetween(now.minus(1, ChronoUnit.MINUTES), now)
                        >= resumeParsingBudgetProperties.maxJobsPerMinute()
                || resumeParseJobRepository.countByStartedAtBetween(
                                now.truncatedTo(ChronoUnit.DAYS), now)
                        >= resumeParsingBudgetProperties.maxJobsPerDay()) {
            return Optional.empty();
        }
        return resumeParseJobRepository
                .findNextJobsForUpdate(ResumeParseJobStatus.QUEUED, PageRequest.of(0, 1))
                .stream()
                .findFirst()
                .map(
                        parseJob -> {
                            // BR-02: Only one worker may process a queued resume parsing job.
                            parseJob.setStatus(ResumeParseJobStatus.PROCESSING);
                            parseJob.setStartedAt(now);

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
