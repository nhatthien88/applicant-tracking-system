package com.tnt.hire_vn.resume.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.tnt.hire_vn.common.ai.gemini.config.GeminiProperties;
import com.tnt.hire_vn.common.ai.resume.ResumeExtractionResult;
import com.tnt.hire_vn.common.exception.BadRequestException;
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
import com.tnt.hire_vn.user.enums.UserRole;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Pageable;

@ExtendWith(MockitoExtension.class)
class ResumeParseJobServiceTest {

    @Mock private ResumeParseJobRepository resumeParseJobRepository;
    @Mock private ResumeRepository resumeRepository;
    @Mock private ParsedResumeRepository parsedResumeRepository;
    @Mock private ResumeExtractionResultMapper resumeExtractionResultMapper;
    @Mock private Clock clock;

    private ResumeParseJobService resumeParseJobService;

    private ResumeParseJob createParseJob(
            Long parseJobId, Resume resume, ResumeParseJobStatus status) {
        ResumeParseJob parseJob =
                ResumeParseJob.builder()
                        .resume(resume)
                        .status(status)
                        .aiProvider("GEMINI")
                        .aiModel("gemini-test-model")
                        .promptVersion("resume-extraction-v1")
                        .build();
        parseJob.setId(parseJobId);
        return parseJob;
    }

    private void stubLockedResumeAndParseJob(
            Long parseJobId, Long resumeId, Resume resume, ResumeParseJob parseJob) {
        when(resumeParseJobRepository.findResumeIdByJobId(parseJobId))
                .thenReturn(Optional.of(resumeId));
        when(resumeRepository.findByIdForUpdate(resumeId)).thenReturn(Optional.of(resume));
        when(resumeParseJobRepository.findByIdWithResumeForUpdate(parseJobId))
                .thenReturn(Optional.of(parseJob));
    }

    @BeforeEach
    void setUp() {
        GeminiProperties geminiProperties =
                new GeminiProperties(
                        "test-api-key",
                        "gemini-test-model",
                        "http://localhost",
                        1000,
                        1000,
                        5000,
                        30000);

        resumeParseJobService =
                new ResumeParseJobService(
                        resumeParseJobRepository,
                        geminiProperties,
                        clock,
                        resumeRepository,
                        parsedResumeRepository,
                        resumeExtractionResultMapper,
                        new ResumeParsingBudgetProperties(2, 50),
                        new ResumeParsingRetryProperties(3));
    }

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

    private Resume createResume(Long resumeId, User candidate) {
        Resume resume =
                Resume.builder()
                        .candidate(candidate)
                        .filePath("resumes/candidate-cv.pdf")
                        .fileName("candidate-cv.pdf")
                        .fileType("application/pdf")
                        .fileSize(1024L)
                        .build();
        resume.setId(resumeId);
        return resume;
    }

    @Test
    void enqueueInitialJob_shouldCreateQueuedFirstAttempt() {
        // Arrange
        User candidate = createCandidate(1L);
        Resume resume = createResume(10L, candidate);

        // Act
        resumeParseJobService.enqueueInitialJob(resume, candidate);

        // Assert
        ArgumentCaptor<ResumeParseJob> jobCaptor = ArgumentCaptor.forClass(ResumeParseJob.class);
        verify(resumeParseJobRepository).save(jobCaptor.capture());

        ResumeParseJob savedJob = jobCaptor.getValue();
        assertEquals(resume, savedJob.getResume());
        assertEquals(candidate, savedJob.getRequestedBy());
        assertEquals(1, savedJob.getAttemptNumber());
        assertEquals(ResumeParseJobStatus.QUEUED, savedJob.getStatus());
        assertEquals("GEMINI", savedJob.getAiProvider());
        assertEquals("gemini-test-model", savedJob.getAiModel());
        assertEquals("resume-extraction-v1", savedJob.getPromptVersion());
    }

    @Test
    void enqueueRetryJob_withFailedLatestAttempt_shouldQueueASecondAttempt() {
        // Arrange
        User candidate = createCandidate(1L);
        Resume resume = createResume(10L, candidate);
        resume.setParsingStatus(ParsingStatus.FAILED);
        resume.setParsingError(ResumeParseJobErrorCode.INVALID_EXTRACTED_TEXT.name());
        ResumeParseJob failedJob = createParseJob(20L, resume, ResumeParseJobStatus.FAILED);
        failedJob.setAttemptNumber(1);
        failedJob.setErrorCode(ResumeParseJobErrorCode.INVALID_EXTRACTED_TEXT.name());

        when(parsedResumeRepository.existsByResume_Id(resume.getId())).thenReturn(false);
        when(resumeParseJobRepository.findByResume_IdAndStatusIn(eq(resume.getId()), any()))
                .thenReturn(List.of());
        when(resumeParseJobRepository.findTopByResume_IdOrderByAttemptNumberDesc(resume.getId()))
                .thenReturn(Optional.of(failedJob));
        when(resumeParseJobRepository.save(any(ResumeParseJob.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        // Act
        ResumeParseJob retryJob = resumeParseJobService.enqueueRetryJob(resume, candidate);

        // Assert
        assertEquals(resume, retryJob.getResume());
        assertEquals(candidate, retryJob.getRequestedBy());
        assertEquals(2, retryJob.getAttemptNumber());
        assertEquals(ResumeParseJobStatus.QUEUED, retryJob.getStatus());
        assertEquals(ParsingStatus.PENDING, resume.getParsingStatus());
        assertNull(resume.getParsingError());
        verify(resumeParseJobRepository).save(retryJob);
    }

    @Test
    void enqueueRetryJob_whenRetryLimitIsReached_shouldRejectWithoutSaving() {
        // Arrange
        User candidate = createCandidate(1L);
        Resume resume = createResume(10L, candidate);
        ResumeParseJob failedJob = createParseJob(20L, resume, ResumeParseJobStatus.FAILED);
        failedJob.setAttemptNumber(3);

        when(parsedResumeRepository.existsByResume_Id(resume.getId())).thenReturn(false);
        when(resumeParseJobRepository.findByResume_IdAndStatusIn(eq(resume.getId()), any()))
                .thenReturn(List.of());
        when(resumeParseJobRepository.findTopByResume_IdOrderByAttemptNumberDesc(resume.getId()))
                .thenReturn(Optional.of(failedJob));

        // Act + Assert
        BadRequestException exception =
                org.junit.jupiter.api.Assertions.assertThrows(
                        BadRequestException.class,
                        () -> resumeParseJobService.enqueueRetryJob(resume, candidate));

        assertEquals("Resume parsing retry limit has been reached", exception.getMessage());
        verify(resumeParseJobRepository, never()).save(any(ResumeParseJob.class));
    }

    @Test
    void claimNextQueuedJob_whenQueueIsEmpty_shouldReturnEmpty() {
        // Arrange
        Instant now = Instant.parse("2026-09-01T10:00:00Z");
        when(clock.instant()).thenReturn(now);
        when(resumeParseJobRepository.findNextJobsForUpdate(
                        eq(ResumeParseJobStatus.QUEUED), any(Pageable.class)))
                .thenReturn(List.of());

        // Act
        Optional<Long> result = resumeParseJobService.claimNextQueuedJob();

        // Assert
        assertTrue(result.isEmpty());
        verify(clock).instant();
    }

    @Test
    void claimNextQueuedJob_whenMinuteBudgetIsReached_shouldNotClaimAJob() {
        // Arrange
        Instant now = Instant.parse("2026-09-01T10:00:00Z");
        when(clock.instant()).thenReturn(now);
        when(resumeParseJobRepository.countByStartedAtBetween(now.minusSeconds(60), now))
                .thenReturn(2L);

        // Act
        Optional<Long> result = resumeParseJobService.claimNextQueuedJob();

        // Assert
        assertTrue(result.isEmpty());
        verify(resumeParseJobRepository, never())
                .findNextJobsForUpdate(eq(ResumeParseJobStatus.QUEUED), any(Pageable.class));
    }

    @Test
    void claimNextQueuedJob_whenQueuedJobExists_shouldMarkProcessingAndReturnId() {
        // Arrange
        Long parseJobId = 20L;
        Instant startedAt = Instant.parse("2026-09-01T10:00:00Z");

        ResumeParseJob queuedJob =
                ResumeParseJob.builder().status(ResumeParseJobStatus.QUEUED).build();
        queuedJob.setId(parseJobId);

        when(resumeParseJobRepository.findNextJobsForUpdate(
                        eq(ResumeParseJobStatus.QUEUED), any(Pageable.class)))
                .thenReturn(List.of(queuedJob));
        when(clock.instant()).thenReturn(startedAt);

        // Act
        Optional<Long> result = resumeParseJobService.claimNextQueuedJob();

        // Assert
        assertEquals(Optional.of(parseJobId), result);
        assertEquals(ResumeParseJobStatus.PROCESSING, queuedJob.getStatus());
        assertEquals(startedAt, queuedJob.getStartedAt());
    }

    @Test
    void completeSuccessfully_withProcessingJob_shouldSaveParsedResumeAndMarkSuccess() {
        // Arrange
        Long resumeId = 10L;
        Long parseJobId = 20L;
        String rawText = "Candidate has Java and Spring Boot experience.";
        Instant completedAt = Instant.parse("2026-09-01T10:30:00Z");

        User candidate = createCandidate(1L);
        Resume resume = createResume(resumeId, candidate);

        ResumeParseJob processingJob =
                ResumeParseJob.builder()
                        .resume(resume)
                        .status(ResumeParseJobStatus.PROCESSING)
                        .aiProvider("GEMINI")
                        .aiModel("gemini-test-model")
                        .promptVersion("resume-extraction-v1")
                        .build();
        processingJob.setId(parseJobId);

        ResumeExtractionResult extractionResult =
                new ResumeExtractionResult(null, null, null, null, List.of(), List.of(), List.of());

        ParsedResume parsedResume =
                ParsedResume.builder()
                        .resume(resume)
                        .sourceParseJob(processingJob)
                        .rawText(rawText)
                        .build();

        when(resumeParseJobRepository.findResumeIdByJobId(parseJobId))
                .thenReturn(Optional.of(resumeId));
        when(resumeRepository.findByIdForUpdate(resumeId)).thenReturn(Optional.of(resume));
        when(resumeParseJobRepository.findByIdWithResumeForUpdate(parseJobId))
                .thenReturn(Optional.of(processingJob));
        when(parsedResumeRepository.existsByResume_Id(resumeId)).thenReturn(false);
        when(clock.instant()).thenReturn(completedAt);
        when(resumeExtractionResultMapper.toParsedResume(
                        processingJob, rawText, extractionResult, completedAt))
                .thenReturn(parsedResume);

        // Act
        boolean result =
                resumeParseJobService.completeSuccessfully(parseJobId, rawText, extractionResult);

        // Assert
        assertTrue(result);
        verify(resumeExtractionResultMapper)
                .toParsedResume(processingJob, rawText, extractionResult, completedAt);
        verify(parsedResumeRepository).save(parsedResume);

        assertEquals(ResumeParseJobStatus.SUCCEEDED, processingJob.getStatus());
        assertEquals(completedAt, processingJob.getCompletedAt());
        assertNull(processingJob.getErrorCode());

        assertEquals(ParsingStatus.SUCCESS, resume.getParsingStatus());
        assertNull(resume.getParsingError());
    }

    @Test
    void completeSuccessfully_withNonProcessingJob_shouldReturnFalseWithoutChanges() {
        // Arrange
        Long resumeId = 10L;
        Long parseJobId = 20L;
        User candidate = createCandidate(1L);
        Resume resume = createResume(resumeId, candidate);
        ResumeParseJob queuedJob = createParseJob(parseJobId, resume, ResumeParseJobStatus.QUEUED);

        stubLockedResumeAndParseJob(parseJobId, resumeId, resume, queuedJob);
        when(clock.instant()).thenReturn(Instant.parse("2026-09-01T10:30:00Z"));

        // Act
        boolean result = resumeParseJobService.completeSuccessfully(parseJobId, "raw text", null);

        // Assert
        assertFalse(result);
        assertEquals(ResumeParseJobStatus.QUEUED, queuedJob.getStatus());
        assertEquals(ParsingStatus.PENDING, resume.getParsingStatus());
        verify(parsedResumeRepository, never()).existsByResume_Id(resumeId);
        verify(parsedResumeRepository, never()).save(any(ParsedResume.class));
    }

    @Test
    void completeSuccessfully_withDeletedResume_shouldFailJobWithoutSavingParsedResume() {
        // Arrange
        Long resumeId = 10L;
        Long parseJobId = 20L;
        Instant completedAt = Instant.parse("2026-09-01T10:30:00Z");

        User candidate = createCandidate(1L);
        Resume resume = createResume(resumeId, candidate);
        resume.setDeletedAt(Instant.parse("2026-09-01T10:00:00Z"));

        ResumeParseJob processingJob =
                createParseJob(parseJobId, resume, ResumeParseJobStatus.PROCESSING);

        stubLockedResumeAndParseJob(parseJobId, resumeId, resume, processingJob);
        when(clock.instant()).thenReturn(completedAt);

        // Act
        boolean result = resumeParseJobService.completeSuccessfully(parseJobId, "raw text", null);

        // Assert
        assertFalse(result);
        assertEquals(ResumeParseJobStatus.FAILED, processingJob.getStatus());
        assertEquals(ResumeParseJobErrorCode.RESUME_DELETED.name(), processingJob.getErrorCode());
        assertEquals(completedAt, processingJob.getCompletedAt());
        assertEquals(ParsingStatus.PENDING, resume.getParsingStatus());
        verify(parsedResumeRepository, never()).existsByResume_Id(resumeId);
        verify(parsedResumeRepository, never()).save(any(ParsedResume.class));
    }

    @Test
    void completeSuccessfully_withExistingParsedResume_shouldPreserveReviewedData() {
        // Arrange
        Long resumeId = 10L;
        Long parseJobId = 20L;
        Instant completedAt = Instant.parse("2026-09-01T10:30:00Z");

        User candidate = createCandidate(1L);
        Resume resume = createResume(resumeId, candidate);
        ResumeParseJob processingJob =
                createParseJob(parseJobId, resume, ResumeParseJobStatus.PROCESSING);

        stubLockedResumeAndParseJob(parseJobId, resumeId, resume, processingJob);
        when(parsedResumeRepository.existsByResume_Id(resumeId)).thenReturn(true);
        when(clock.instant()).thenReturn(completedAt);

        // Act
        boolean result = resumeParseJobService.completeSuccessfully(parseJobId, "raw text", null);

        // Assert
        assertFalse(result);
        assertEquals(ResumeParseJobStatus.FAILED, processingJob.getStatus());
        assertEquals(
                ResumeParseJobErrorCode.PARSED_RESUME_ALREADY_EXISTS.name(),
                processingJob.getErrorCode());
        assertEquals(completedAt, processingJob.getCompletedAt());
        assertEquals(ParsingStatus.SUCCESS, resume.getParsingStatus());
        assertNull(resume.getParsingError());

        verify(resumeExtractionResultMapper, never()).toParsedResume(any(), any(), any(), any());
        verify(parsedResumeRepository, never()).save(any(ParsedResume.class));
    }

    @Test
    void completeFailed_withProcessingJobAndActiveResume_shouldMarkBothFailed() {
        // Arrange
        Long resumeId = 10L;
        Long parseJobId = 20L;
        Instant completedAt = Instant.parse("2026-09-01T10:30:00Z");
        ResumeParseJobErrorCode errorCode = ResumeParseJobErrorCode.AI_EXTRACTION_FAILED;

        User candidate = createCandidate(1L);
        Resume resume = createResume(resumeId, candidate);
        ResumeParseJob processingJob =
                createParseJob(parseJobId, resume, ResumeParseJobStatus.PROCESSING);

        stubLockedResumeAndParseJob(parseJobId, resumeId, resume, processingJob);
        when(clock.instant()).thenReturn(completedAt);

        // Act
        boolean result = resumeParseJobService.completeFailed(parseJobId, errorCode);

        // Assert
        assertTrue(result);
        assertEquals(ResumeParseJobStatus.FAILED, processingJob.getStatus());
        assertEquals(errorCode.name(), processingJob.getErrorCode());
        assertEquals(completedAt, processingJob.getCompletedAt());
        assertEquals(ParsingStatus.FAILED, resume.getParsingStatus());
        assertEquals(errorCode.name(), resume.getParsingError());
    }

    @Test
    void completeFailed_withDeletedResume_shouldFailJobButKeepResumeUnchanged() {
        // Arrange
        Long resumeId = 10L;
        Long parseJobId = 20L;
        Instant completedAt = Instant.parse("2026-09-01T10:30:00Z");
        ResumeParseJobErrorCode errorCode = ResumeParseJobErrorCode.PDF_TEXT_EXTRACTION_FAILED;

        User candidate = createCandidate(1L);
        Resume resume = createResume(resumeId, candidate);
        resume.setDeletedAt(Instant.parse("2026-09-01T10:00:00Z"));

        ResumeParseJob processingJob =
                createParseJob(parseJobId, resume, ResumeParseJobStatus.PROCESSING);

        stubLockedResumeAndParseJob(parseJobId, resumeId, resume, processingJob);
        when(clock.instant()).thenReturn(completedAt);

        // Act
        boolean result = resumeParseJobService.completeFailed(parseJobId, errorCode);

        // Assert
        assertTrue(result);
        assertEquals(ResumeParseJobStatus.FAILED, processingJob.getStatus());
        assertEquals(errorCode.name(), processingJob.getErrorCode());
        assertEquals(completedAt, processingJob.getCompletedAt());
        assertEquals(ParsingStatus.PENDING, resume.getParsingStatus());
        assertNull(resume.getParsingError());
    }

    @Test
    void completeFailed_withNonProcessingJob_shouldReturnFalseWithoutChanges() {
        // Arrange
        Long resumeId = 10L;
        Long parseJobId = 20L;

        User candidate = createCandidate(1L);
        Resume resume = createResume(resumeId, candidate);
        ResumeParseJob queuedJob = createParseJob(parseJobId, resume, ResumeParseJobStatus.QUEUED);

        stubLockedResumeAndParseJob(parseJobId, resumeId, resume, queuedJob);

        // Act
        boolean result =
                resumeParseJobService.completeFailed(
                        parseJobId, ResumeParseJobErrorCode.UNEXPECTED_PROCESSING_ERROR);

        // Assert
        assertFalse(result);
        assertEquals(ResumeParseJobStatus.QUEUED, queuedJob.getStatus());
        assertEquals(ParsingStatus.PENDING, resume.getParsingStatus());
        verifyNoInteractions(clock);
    }
}
