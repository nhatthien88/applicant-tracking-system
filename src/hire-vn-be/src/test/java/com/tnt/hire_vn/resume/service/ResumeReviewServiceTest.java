package com.tnt.hire_vn.resume.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.tnt.hire_vn.application.entity.Application;
import com.tnt.hire_vn.application.repository.ApplicationRepository;
import com.tnt.hire_vn.common.audit.service.AuditLogService;
import com.tnt.hire_vn.common.exception.BadRequestException;
import com.tnt.hire_vn.common.exception.ConflictException;
import com.tnt.hire_vn.common.exception.ResourceNotFoundException;
import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.matching.dto.response.MatchingRecalculationJobResponse;
import com.tnt.hire_vn.matching.enums.MatchingRecalculationJobStatus;
import com.tnt.hire_vn.matching.service.MatchingRecalculationJobService;
import com.tnt.hire_vn.resume.dto.request.ReviewParsedResumeRequest;
import com.tnt.hire_vn.resume.dto.response.ResumeReviewResponse;
import com.tnt.hire_vn.resume.entity.ParsedResume;
import com.tnt.hire_vn.resume.entity.Resume;
import com.tnt.hire_vn.resume.enums.ReviewStatus;
import com.tnt.hire_vn.resume.repository.ParsedResumeRepository;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.enums.UserRole;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ResumeReviewServiceTest {

    private static final Long HR_ID = 10L;
    private static final Long JOB_ID = 20L;
    private static final Long APPLICATION_ID = 30L;
    private static final Long RESUME_ID = 40L;
    private static final Long PARSED_RESUME_ID = 50L;
    private static final Instant REVIEWED_AT = Instant.parse("2026-09-04T09:00:00Z");

    @Mock private ApplicationRepository applicationRepository;
    @Mock private ParsedResumeRepository parsedResumeRepository;
    @Mock private AuditLogService auditLogService;
    @Mock private MatchingRecalculationJobService matchingRecalculationJobService;

    private ResumeReviewService resumeReviewService;

    @BeforeEach
    void setUp() {
        resumeReviewService =
                new ResumeReviewService(
                        applicationRepository,
                        parsedResumeRepository,
                        auditLogService,
                        matchingRecalculationJobService,
                        new SkillListNormalizer(),
                        Clock.fixed(REVIEWED_AT, ZoneOffset.UTC));
    }

    @Test
    void reviewParsedResume_withOwnedApplication_shouldPreserveSourceTraceAndAuditReview()
            throws Exception {
        User hr = createUser(HR_ID, UserRole.HR);
        Application application = createApplication(hr);
        ParsedResume parsedResume = createParsedResume(application.getResume());
        JsonNode originalExtractionResult = parsedResume.getExtractionResult().deepCopy();
        ReviewParsedResumeRequest request =
                new ReviewParsedResumeRequest(
                        0L,
                        "  Nguyen Van An  ",
                        "an.reviewed@example.com",
                        "0901234567",
                        "Reviewed summary",
                        values("Java", "Spring Boot"),
                        values("Backend engineer"),
                        values("Computer Science"));

        when(applicationRepository.findByIdAndJob_IdAndJob_Hr_Id(APPLICATION_ID, JOB_ID, HR_ID))
                .thenReturn(Optional.of(application));
        when(parsedResumeRepository.findByResume_Id(RESUME_ID))
                .thenReturn(Optional.of(parsedResume));
        when(parsedResumeRepository.saveAndFlush(any(ParsedResume.class)))
                .thenAnswer(
                        invocation -> {
                            ParsedResume saved = invocation.getArgument(0);
                            saved.setVersion(1L);
                            return saved;
                        });
        MatchingRecalculationJobResponse matchingJob =
                new MatchingRecalculationJobResponse(
                        70L,
                        JOB_ID,
                        MatchingRecalculationJobStatus.QUEUED,
                        null,
                        null,
                        null,
                        null,
                        null);
        when(matchingRecalculationJobService.enqueueAfterResumeReview(HR_ID, JOB_ID))
                .thenReturn(matchingJob);

        ResumeReviewResponse response =
                resumeReviewService.reviewParsedResume(HR_ID, JOB_ID, APPLICATION_ID, request);

        assertEquals(ReviewStatus.REVIEWED, response.reviewStatus());
        assertEquals(1L, response.version());
        assertEquals("Nguyen Van An", response.fullName());
        assertEquals(REVIEWED_AT, response.reviewedAt());
        assertEquals(matchingJob, response.matchingRecalculationJob());
        assertEquals(
                "Original CV text", ((Map<?, ?>) response.extractionResult()).get("sourceText"));
        assertEquals(originalExtractionResult, parsedResume.getExtractionResult());

        verify(auditLogService)
                .recordParsedResumeReview(
                        eq(hr),
                        eq(PARSED_RESUME_ID),
                        eq(0L),
                        eq(1L),
                        eq(REVIEWED_AT),
                        argThat(
                                updatedFields ->
                                        updatedFields.containsAll(
                                                List.of("fullName", "summary", "skills"))));
        verify(matchingRecalculationJobService).enqueueAfterResumeReview(HR_ID, JOB_ID);
    }

    @Test
    void reviewParsedResume_withGroupedSkills_shouldStoreAtomicSkills() {
        // Arrange
        User hr = createUser(HR_ID, UserRole.HR);
        Application application = createApplication(hr);
        ParsedResume parsedResume = createParsedResume(application.getResume());
        ReviewParsedResumeRequest request =
                new ReviewParsedResumeRequest(
                        0L,
                        "Nguyen Van An",
                        "an@example.com",
                        "0901234567",
                        "Summary",
                        values("SQL, Excel, Python"),
                        values("Experience"),
                        values("Education"));

        when(applicationRepository.findByIdAndJob_IdAndJob_Hr_Id(APPLICATION_ID, JOB_ID, HR_ID))
                .thenReturn(Optional.of(application));
        when(parsedResumeRepository.findByResume_Id(RESUME_ID))
                .thenReturn(Optional.of(parsedResume));
        when(parsedResumeRepository.saveAndFlush(any(ParsedResume.class))).thenReturn(parsedResume);

        // Act
        resumeReviewService.reviewParsedResume(HR_ID, JOB_ID, APPLICATION_ID, request);

        // Assert
        assertEquals(List.of("SQL", "Excel", "Python"), jsonValues(parsedResume.getSkills()));
        verify(matchingRecalculationJobService).enqueueAfterResumeReview(HR_ID, JOB_ID);
    }

    @Test
    void reviewParsedResume_withStaleVersion_shouldRejectWithoutWriting() {
        User hr = createUser(HR_ID, UserRole.HR);
        Application application = createApplication(hr);
        ParsedResume parsedResume = createParsedResume(application.getResume());
        parsedResume.setVersion(2L);

        when(applicationRepository.findByIdAndJob_IdAndJob_Hr_Id(APPLICATION_ID, JOB_ID, HR_ID))
                .thenReturn(Optional.of(application));
        when(parsedResumeRepository.findByResume_Id(RESUME_ID))
                .thenReturn(Optional.of(parsedResume));

        ConflictException exception =
                assertThrows(
                        ConflictException.class,
                        () ->
                                resumeReviewService.reviewParsedResume(
                                        HR_ID, JOB_ID, APPLICATION_ID, validRequest(1L)));

        assertEquals(
                "Parsed resume has been updated. Reload it before saving changes.",
                exception.getMessage());
        verify(parsedResumeRepository, never()).saveAndFlush(any());
        verifyNoInteractions(auditLogService);
    }

    @Test
    void reviewParsedResume_withNonArrayFields_shouldRejectBeforeQueryingData() {
        ReviewParsedResumeRequest request =
                new ReviewParsedResumeRequest(
                        0L,
                        "Nguyen Van An",
                        "an@example.com",
                        "0901234567",
                        "Summary",
                        JsonNodeFactory.instance.objectNode(),
                        values("Experience"),
                        values("Education"));

        BadRequestException exception =
                assertThrows(
                        BadRequestException.class,
                        () ->
                                resumeReviewService.reviewParsedResume(
                                        HR_ID, JOB_ID, APPLICATION_ID, request));

        assertEquals(
                "Skills, experiences, and educations must be JSON arrays", exception.getMessage());
        verifyNoInteractions(applicationRepository, parsedResumeRepository, auditLogService);
    }

    @Test
    void getResumeForReview_withNonOwnedApplication_shouldNotExposeSourceTrace() {
        when(applicationRepository.findByIdAndJob_IdAndJob_Hr_Id(APPLICATION_ID, JOB_ID, HR_ID))
                .thenReturn(Optional.empty());

        ResourceNotFoundException exception =
                assertThrows(
                        ResourceNotFoundException.class,
                        () ->
                                resumeReviewService.getResumeForReview(
                                        HR_ID, JOB_ID, APPLICATION_ID));

        assertEquals("Application not found with id: 30", exception.getMessage());
        verifyNoInteractions(parsedResumeRepository, auditLogService);
    }

    @Test
    void getResumeForReview_withOwnedApplication_shouldReturnSourceTraceAndAuditView() {
        User hr = createUser(HR_ID, UserRole.HR);
        Application application = createApplication(hr);
        ParsedResume parsedResume = createParsedResume(application.getResume());

        when(applicationRepository.findByIdAndJob_IdAndJob_Hr_Id(APPLICATION_ID, JOB_ID, HR_ID))
                .thenReturn(Optional.of(application));
        when(parsedResumeRepository.findByResume_Id(RESUME_ID))
                .thenReturn(Optional.of(parsedResume));

        ResumeReviewResponse response =
                resumeReviewService.getResumeForReview(HR_ID, JOB_ID, APPLICATION_ID);

        assertEquals(
                "Original CV text", ((Map<?, ?>) response.extractionResult()).get("sourceText"));
        verify(auditLogService).recordParsedResumeView(hr, PARSED_RESUME_ID, APPLICATION_ID);
    }

    private ReviewParsedResumeRequest validRequest(Long version) {
        return new ReviewParsedResumeRequest(
                version,
                "Nguyen Van An",
                "an@example.com",
                "0901234567",
                "Summary",
                values("Java"),
                values("Experience"),
                values("Education"));
    }

    private Application createApplication(User hr) {
        User candidate = createUser(11L, UserRole.CANDIDATE);
        Job job = Job.builder().hr(hr).title("Backend Engineer").build();
        job.setId(JOB_ID);

        Resume resume =
                Resume.builder()
                        .candidate(candidate)
                        .filePath("resumes/11/resume.pdf")
                        .fileName("resume.pdf")
                        .fileType("PDF")
                        .fileSize(1024L)
                        .build();
        resume.setId(RESUME_ID);

        Application application =
                Application.builder().candidate(candidate).job(job).resume(resume).build();
        application.setId(APPLICATION_ID);
        return application;
    }

    private ParsedResume createParsedResume(Resume resume) {
        ParsedResume parsedResume =
                ParsedResume.builder()
                        .resume(resume)
                        .fullName("Original Name")
                        .email("original@example.com")
                        .phoneNumber("0900000000")
                        .summary("Original summary")
                        .skills(jsonArray("Original skill"))
                        .experiences(jsonArray("Original experience"))
                        .educations(jsonArray("Original education"))
                        .rawText("Original CV text")
                        .extractionResult(
                                JsonNodeFactory.instance
                                        .objectNode()
                                        .put("sourceText", "Original CV text"))
                        .reviewStatus(ReviewStatus.PENDING_REVIEW)
                        .version(0L)
                        .build();
        parsedResume.setId(PARSED_RESUME_ID);
        return parsedResume;
    }

    private User createUser(Long id, UserRole role) {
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

    private List<String> values(String... values) {
        return List.of(values);
    }

    private JsonNode jsonArray(String... values) {
        return JsonNodeFactory.instance
                .arrayNode()
                .addAll(
                        java.util.Arrays.stream(values)
                                .map(JsonNodeFactory.instance::textNode)
                                .toList());
    }

    private List<String> jsonValues(JsonNode values) {
        return values.findValuesAsText("value").isEmpty()
                ? java.util.stream.StreamSupport.stream(values.spliterator(), false)
                        .map(JsonNode::asText)
                        .toList()
                : values.findValuesAsText("value");
    }
}
