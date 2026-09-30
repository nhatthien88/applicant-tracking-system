package com.tnt.hire_vn.matching.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.tnt.hire_vn.application.entity.Application;
import com.tnt.hire_vn.application.repository.ApplicationRepository;
import com.tnt.hire_vn.common.ai.embedding.EmbeddingClient;
import com.tnt.hire_vn.common.ai.embedding.EmbeddingClient.EmbeddingDescriptor;
import com.tnt.hire_vn.common.ai.embedding.EmbeddingClient.EmbeddingResult;
import com.tnt.hire_vn.common.ai.embedding.config.GeminiEmbeddingProperties;
import com.tnt.hire_vn.common.audit.service.AuditLogService;
import com.tnt.hire_vn.common.exception.BadRequestException;
import com.tnt.hire_vn.common.exception.ResourceNotFoundException;
import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.job.repository.JobRepository;
import com.tnt.hire_vn.matching.dto.request.UpdateMatchingConfigRequest;
import com.tnt.hire_vn.matching.dto.response.MatchingRecalculationResponse;
import com.tnt.hire_vn.matching.repository.MatchingDataRepository;
import com.tnt.hire_vn.matching.repository.MatchingDataRepository.MatchingConfig;
import com.tnt.hire_vn.resume.entity.ParsedResume;
import com.tnt.hire_vn.resume.entity.Resume;
import com.tnt.hire_vn.resume.enums.ReviewStatus;
import com.tnt.hire_vn.resume.repository.ParsedResumeRepository;
import com.tnt.hire_vn.resume.service.SkillListNormalizer;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.enums.UserRole;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class MatchingServiceTest {

    private static final Long HR_ID = 10L;
    private static final Long JOB_ID = 20L;
    private static final Long APPLICATION_ID = 30L;
    private static final Long RESUME_ID = 40L;
    private static final Long PARSED_RESUME_ID = 50L;
    private static final Instant NOW = Instant.parse("2026-09-04T10:00:00Z");

    @Mock private JobRepository jobRepository;
    @Mock private ApplicationRepository applicationRepository;
    @Mock private ParsedResumeRepository parsedResumeRepository;
    @Mock private MatchingDataRepository matchingDataRepository;
    @Mock private EmbeddingClient embeddingClient;
    @Mock private MatchingResultWriter matchingResultWriter;
    @Mock private AuditLogService auditLogService;

    private MatchingService matchingService;

    @BeforeEach
    void setUp() {
        GeminiEmbeddingProperties embeddingProperties =
                new GeminiEmbeddingProperties("gemini-embedding-001", 768, 6000, 20);
        MatchingContentBuilder contentBuilder = new MatchingContentBuilder(embeddingProperties);
        matchingService =
                new MatchingService(
                        jobRepository,
                        applicationRepository,
                        parsedResumeRepository,
                        matchingDataRepository,
                        embeddingClient,
                        embeddingProperties,
                        contentBuilder,
                        new MatchScoreCalculator(
                                contentBuilder,
                                new SkillListNormalizer(),
                                new SkillMatcher(contentBuilder),
                                new ExperienceDurationCalculator(Clock.fixed(NOW, ZoneOffset.UTC))),
                        matchingResultWriter,
                        auditLogService,
                        Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    void recalculateMatches_shouldUseOnlyReviewedResumesAndKeepApplicationStatusUntouched() {
        User hr = user(HR_ID, UserRole.HR);
        Job job = job(hr);
        Application reviewedApplication = application(job, ReviewStatus.REVIEWED);
        Application pendingApplication = application(job, ReviewStatus.PENDING_REVIEW);
        pendingApplication.setId(31L);
        pendingApplication.getResume().setId(41L);
        ParsedResume reviewedResume =
                parsedResume(reviewedApplication.getResume(), ReviewStatus.REVIEWED);
        ParsedResume pendingResume =
                parsedResume(pendingApplication.getResume(), ReviewStatus.PENDING_REVIEW);
        pendingResume.setId(51L);

        when(jobRepository.findByIdAndHr_Id(JOB_ID, HR_ID)).thenReturn(Optional.of(job));
        when(applicationRepository.findByJob_IdOrderByCreatedAtAsc(JOB_ID))
                .thenReturn(List.of(reviewedApplication, pendingApplication));
        when(parsedResumeRepository.findByResume_IdIn(List.of(RESUME_ID, 41L)))
                .thenReturn(List.of(reviewedResume, pendingResume));
        when(matchingDataRepository.getOrCreateConfig(JOB_ID)).thenReturn(defaultConfig());
        when(embeddingClient.descriptor())
                .thenReturn(new EmbeddingDescriptor("GEMINI", "gemini-embedding-001", 768));
        when(matchingDataRepository.findJobEmbedding(JOB_ID)).thenReturn(Optional.empty());
        when(matchingDataRepository.findParsedResumeEmbedding(PARSED_RESUME_ID))
                .thenReturn(Optional.empty());
        when(embeddingClient.embed(any())).thenReturn(embedding());
        when(matchingDataRepository.getSemanticSimilarity(JOB_ID, PARSED_RESUME_ID))
                .thenReturn(0.75);

        MatchingRecalculationResponse response = matchingService.recalculateMatches(HR_ID, JOB_ID);

        assertEquals(1, response.eligibleApplicationCount());
        assertEquals(1, response.recalculatedCount());
        assertEquals(NOW, response.calculatedAt());
        assertEquals(ReviewStatus.REVIEWED, reviewedResume.getReviewStatus());
        verify(matchingResultWriter)
                .saveResults(
                        eq(hr),
                        eq(JOB_ID),
                        org.mockito.ArgumentMatchers.argThat(
                                results ->
                                        results.getFirst().applicationId().equals(APPLICATION_ID)));
        verify(matchingDataRepository, never()).findParsedResumeEmbedding(51L);
    }

    @Test
    void recalculateMatches_withoutReviewedResume_shouldNotCallEmbeddingProvider() {
        User hr = user(HR_ID, UserRole.HR);
        Job job = job(hr);

        when(jobRepository.findByIdAndHr_Id(JOB_ID, HR_ID)).thenReturn(Optional.of(job));
        when(applicationRepository.findByJob_IdOrderByCreatedAtAsc(JOB_ID)).thenReturn(List.of());
        when(parsedResumeRepository.findByResume_IdIn(List.of())).thenReturn(List.of());
        when(matchingDataRepository.getOrCreateConfig(JOB_ID)).thenReturn(defaultConfig());

        MatchingRecalculationResponse response = matchingService.recalculateMatches(HR_ID, JOB_ID);

        assertEquals(0, response.recalculatedCount());
        verifyNoInteractions(embeddingClient);
        verify(matchingResultWriter).saveResults(hr, JOB_ID, List.of());
    }

    @Test
    void updateConfig_withWeightsNotTotalingOneHundred_shouldRejectBeforeWriting() {
        User hr = user(HR_ID, UserRole.HR);
        when(jobRepository.findByIdAndHr_Id(JOB_ID, HR_ID)).thenReturn(Optional.of(job(hr)));
        UpdateMatchingConfigRequest request =
                new UpdateMatchingConfigRequest(
                        0L,
                        BigDecimal.valueOf(50),
                        BigDecimal.valueOf(30),
                        BigDecimal.valueOf(10),
                        BigDecimal.valueOf(70),
                        BigDecimal.valueOf(50));

        BadRequestException exception =
                assertThrows(
                        BadRequestException.class,
                        () -> matchingService.updateConfig(HR_ID, JOB_ID, request));

        assertEquals("Matching weights must total exactly 100", exception.getMessage());
        verifyNoInteractions(matchingDataRepository, matchingResultWriter, auditLogService);
    }

    @Test
    void getConfig_forJobNotOwnedByHr_shouldNotExposeConfiguration() {
        when(jobRepository.findByIdAndHr_Id(JOB_ID, HR_ID)).thenReturn(Optional.empty());

        ResourceNotFoundException exception =
                assertThrows(
                        ResourceNotFoundException.class,
                        () -> matchingService.getConfig(HR_ID, JOB_ID));

        assertEquals("Job not found with id: 20", exception.getMessage());
        verifyNoInteractions(matchingDataRepository, matchingResultWriter, auditLogService);
    }

    private MatchingConfig defaultConfig() {
        return new MatchingConfig(
                0L,
                BigDecimal.valueOf(50),
                BigDecimal.valueOf(35),
                BigDecimal.valueOf(15),
                BigDecimal.valueOf(70),
                BigDecimal.valueOf(50));
    }

    private EmbeddingResult embedding() {
        return new EmbeddingResult(
                "GEMINI", "gemini-embedding-001", Collections.nCopies(768, 0.1F));
    }

    private Job job(User hr) {
        Job job =
                Job.builder()
                        .hr(hr)
                        .title("Backend Engineer")
                        .description("Build APIs with Java and Spring Boot")
                        .requirements("Java, Spring Boot, and PostgreSQL")
                        .build();
        job.setId(JOB_ID);
        return job;
    }

    private Application application(Job job, ReviewStatus reviewStatus) {
        User candidate = user(11L, UserRole.CANDIDATE);
        Resume resume =
                Resume.builder()
                        .candidate(candidate)
                        .filePath("resumes/11/resume.pdf")
                        .fileName("resume.pdf")
                        .fileType("PDF")
                        .fileSize(100L)
                        .build();
        resume.setId(RESUME_ID);
        Application application =
                Application.builder().candidate(candidate).job(job).resume(resume).build();
        application.setId(APPLICATION_ID);
        return application;
    }

    private ParsedResume parsedResume(Resume resume, ReviewStatus reviewStatus) {
        ParsedResume parsedResume =
                ParsedResume.builder()
                        .resume(resume)
                        .summary("Java engineer")
                        .skills(jsonArray("Java", "Spring Boot"))
                        .experiences(jsonArray("Two years backend development"))
                        .educations(jsonArray("Computer Science"))
                        .rawText("private raw CV text")
                        .reviewStatus(reviewStatus)
                        .build();
        parsedResume.setId(PARSED_RESUME_ID);
        return parsedResume;
    }

    private User user(Long id, UserRole role) {
        User user =
                User.builder()
                        .email(role.name().toLowerCase() + id + "@example.com")
                        .passwordHash("hashed-password")
                        .role(role)
                        .isActive(true)
                        .build();
        user.setId(id);
        return user;
    }

    private JsonNode jsonArray(String... values) {
        return JsonNodeFactory.instance
                .arrayNode()
                .addAll(
                        java.util.Arrays.stream(values)
                                .map(JsonNodeFactory.instance::textNode)
                                .toList());
    }
}
