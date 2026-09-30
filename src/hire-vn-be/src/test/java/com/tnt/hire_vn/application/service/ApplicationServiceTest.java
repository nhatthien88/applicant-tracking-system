package com.tnt.hire_vn.application.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.tnt.hire_vn.application.dto.request.ApplyJobRequest;
import com.tnt.hire_vn.application.dto.response.ApplicationSummaryResponse;
import com.tnt.hire_vn.application.entity.Application;
import com.tnt.hire_vn.application.enums.ApplicationStatus;
import com.tnt.hire_vn.application.repository.ApplicationRepository;
import com.tnt.hire_vn.common.audit.service.AuditLogService;
import com.tnt.hire_vn.common.exception.BadRequestException;
import com.tnt.hire_vn.common.exception.ConflictException;
import com.tnt.hire_vn.common.exception.ForbiddenActionException;
import com.tnt.hire_vn.common.exception.ResourceNotFoundException;
import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.job.enums.JobStatus;
import com.tnt.hire_vn.job.repository.JobRepository;
import com.tnt.hire_vn.resume.entity.ParsedResume;
import com.tnt.hire_vn.resume.entity.Resume;
import com.tnt.hire_vn.resume.enums.ParsingStatus;
import com.tnt.hire_vn.resume.enums.ReviewStatus;
import com.tnt.hire_vn.resume.repository.ParsedResumeRepository;
import com.tnt.hire_vn.resume.repository.ResumeRepository;
import com.tnt.hire_vn.storage.StorageService;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.entity.UserProfile;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserProfileRepository;
import com.tnt.hire_vn.user.repository.UserRepository;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.sql.SQLException;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.hibernate.exception.ConstraintViolationException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

@ExtendWith(MockitoExtension.class)
public class ApplicationServiceTest {

    @Mock private ApplicationRepository applicationRepository;
    @Mock private UserRepository userRepository;
    @Mock private UserProfileRepository userProfileRepository;
    @Mock private JobRepository jobRepository;
    @Mock private ResumeRepository resumeRepository;
    @Mock private ParsedResumeRepository parsedResumeRepository;
    @Mock private StorageService storageService;
    @Mock private AuditLogService auditLogService;

    @InjectMocks private ApplicationService applicationService;

    private User createCandidate(Long candidateId, boolean active) {
        String email = active ? "candidate@example.com" : "inactive-candidate@example.com";

        User candidate =
                User.builder()
                        .email(email)
                        .passwordHash("hashed-password")
                        .role(UserRole.CANDIDATE)
                        .isActive(active)
                        .build();
        candidate.setId(candidateId);

        return candidate;
    }

    private Job createJob(Long jobId, JobStatus jobStatus) {
        Job job = Job.builder().title("Backend Developer").jobStatus(jobStatus).build();
        job.setId(jobId);

        return job;
    }

    private Resume createResume(Long resumeId, User candidate) {
        Resume resume =
                Resume.builder()
                        .candidate(candidate)
                        .filePath("resumes/1/resume.pdf")
                        .fileName("resume.pdf")
                        .fileType("PDF")
                        .fileSize(1024L)
                        .build();
        resume.setId(resumeId);

        return resume;
    }

    @Test
    void applyJob_withMissingJob_shouldThrowResourceNotFoundException() {
        // Arrange
        Long candidateId = 1L;
        Long jobId = 10L;
        ApplyJobRequest request = new ApplyJobRequest(100L);

        when(jobRepository.findById(jobId)).thenReturn(Optional.empty());

        // Act
        ResourceNotFoundException exception =
                assertThrows(
                        ResourceNotFoundException.class,
                        () -> applicationService.applyJob(candidateId, jobId, request));

        // Assert
        assertEquals("Job not found with id: 10", exception.getMessage());
        verify(jobRepository).findById(jobId);
        verifyNoInteractions(
                resumeRepository,
                applicationRepository,
                userRepository,
                userProfileRepository,
                parsedResumeRepository);
    }

    @Test
    void applyJob_withMissingCandidate_shouldThrowResourceNotFoundException() {
        // Arrange
        Long candidateId = 1L;
        Long jobId = 10L;
        Long resumeId = 100L;

        User candidate = createCandidate(candidateId, true);
        Job openJob = createJob(jobId, JobStatus.OPEN);
        Resume resume = createResume(resumeId, candidate);

        when(jobRepository.findById(jobId)).thenReturn(Optional.of(openJob));
        when(resumeRepository.findByIdAndCandidate_IdAndDeletedAtIsNull(resumeId, candidateId))
                .thenReturn(Optional.of(resume));
        when(applicationRepository.existsByJob_IdAndCandidate_Id(jobId, candidateId))
                .thenReturn(false);
        when(userRepository.findById(candidateId)).thenReturn(Optional.empty());

        // Act
        ResourceNotFoundException exception =
                assertThrows(
                        ResourceNotFoundException.class,
                        () ->
                                applicationService.applyJob(
                                        candidateId, jobId, new ApplyJobRequest(resumeId)));

        // Assert
        assertEquals("Candidate not found with id: 1", exception.getMessage());
        verify(applicationRepository, never()).save(any(Application.class));
        verifyNoInteractions(userProfileRepository, parsedResumeRepository);
    }

    @Test
    void applyJob_withNonCandidateUser_shouldThrowForbiddenActionException() {
        // Arrange
        Long candidateId = 1L;
        Long jobId = 10L;
        Long resumeId = 100L;

        User hrUser =
                User.builder()
                        .email("hr@example.com")
                        .passwordHash("hashed-password")
                        .role(UserRole.HR)
                        .isActive(true)
                        .build();
        hrUser.setId(candidateId);

        Job openJob = createJob(jobId, JobStatus.OPEN);
        Resume resume = createResume(resumeId, hrUser);

        when(jobRepository.findById(jobId)).thenReturn(Optional.of(openJob));
        when(resumeRepository.findByIdAndCandidate_IdAndDeletedAtIsNull(resumeId, candidateId))
                .thenReturn(Optional.of(resume));
        when(applicationRepository.existsByJob_IdAndCandidate_Id(jobId, candidateId))
                .thenReturn(false);
        when(userRepository.findById(candidateId)).thenReturn(Optional.of(hrUser));

        // Act
        ForbiddenActionException exception =
                assertThrows(
                        ForbiddenActionException.class,
                        () ->
                                applicationService.applyJob(
                                        candidateId, jobId, new ApplyJobRequest(resumeId)));

        // Assert
        assertEquals("Inactive candidate cannot apply to jobs", exception.getMessage());
        verify(applicationRepository, never()).save(any(Application.class));
        verifyNoInteractions(userProfileRepository, parsedResumeRepository);
    }

    @Test
    void applyJob_withClosedJob_shouldThrowBadRequestException() {
        // Arrange
        Long candidateId = 1L;
        Long jobId = 10L;
        Long resumeId = 100L;

        Job closedJob = createJob(jobId, JobStatus.CLOSED);

        when(jobRepository.findById(jobId)).thenReturn(Optional.of(closedJob));

        ApplyJobRequest request = new ApplyJobRequest(resumeId);

        // Act
        BadRequestException exception =
                assertThrows(
                        BadRequestException.class,
                        () -> applicationService.applyJob(candidateId, jobId, request));
        // Assert
        assertEquals("Job is not open for applications", exception.getMessage());
        verify(applicationRepository, never()).save(org.mockito.ArgumentMatchers.any());
    }

    @Test
    void applyJob_withResumeNotOwnedByCandidate_shouldThrowNotFoundException() {
        // Arrange
        Long candidateId = 1L;
        Long jobId = 10L;
        Long resumeId = 100L;

        Job openJob = createJob(jobId, JobStatus.OPEN);

        when(jobRepository.findById(jobId)).thenReturn(Optional.of(openJob));
        when(resumeRepository.findByIdAndCandidate_IdAndDeletedAtIsNull(resumeId, candidateId))
                .thenReturn(Optional.empty());

        ApplyJobRequest request = new ApplyJobRequest(resumeId);
        // Act
        ResourceNotFoundException exception =
                assertThrows(
                        ResourceNotFoundException.class,
                        () -> applicationService.applyJob(candidateId, jobId, request));
        // Assert
        assertEquals("Resume not found with id: 100", exception.getMessage());
        verify(resumeRepository).findByIdAndCandidate_IdAndDeletedAtIsNull(resumeId, candidateId);
        verifyNoInteractions(
                applicationRepository,
                userRepository,
                userProfileRepository,
                parsedResumeRepository);
    }

    @Test
    void applyJob_withValidCandidateOpenJobAndOwnedResume_shouldCreatePendingApplication() {
        // Arrange
        Long candidateId = 1L;
        Long jobId = 10L;
        Long resumeId = 100L;
        Long applicationId = 1000L;

        User candidate = createCandidate(candidateId, true);

        Job openJob = createJob(jobId, JobStatus.OPEN);

        Resume resume = createResume(resumeId, candidate);

        UserProfile profile =
                UserProfile.builder()
                        .user(candidate)
                        .fullName("Test Candidate")
                        .phoneNumber("0900000001")
                        .location("Ho Chi Minh City")
                        .build();

        when(jobRepository.findById(jobId)).thenReturn(Optional.of(openJob));
        when(resumeRepository.findByIdAndCandidate_IdAndDeletedAtIsNull(resumeId, candidateId))
                .thenReturn(Optional.of(resume));
        when(applicationRepository.existsByJob_IdAndCandidate_Id(jobId, candidateId))
                .thenReturn(false);
        when(userRepository.findById(candidateId)).thenReturn(Optional.of(candidate));
        when(applicationRepository.saveAndFlush(any(Application.class)))
                .thenAnswer(
                        invocation -> {
                            Application application = invocation.getArgument(0);
                            application.setId(applicationId);
                            return application;
                        });
        when(userProfileRepository.findByUser_Id(candidateId)).thenReturn(Optional.of(profile));
        when(parsedResumeRepository.findByResume_Id(resumeId)).thenReturn(Optional.empty());

        ApplyJobRequest request = new ApplyJobRequest(resumeId);

        // Act
        var response = applicationService.applyJob(candidateId, jobId, request);

        // Assert
        ArgumentCaptor<Application> applicationCaptor = ArgumentCaptor.forClass(Application.class);
        verify(applicationRepository).saveAndFlush(applicationCaptor.capture());

        Application savedApplication = applicationCaptor.getValue();
        assertEquals(candidate, savedApplication.getCandidate());
        assertEquals(openJob, savedApplication.getJob());
        assertEquals(resume, savedApplication.getResume());
        assertEquals(ApplicationStatus.PENDING, savedApplication.getStatus());

        assertEquals(applicationId, response.id());
        assertEquals(jobId, response.job().id());
        assertEquals(candidateId, response.candidate().id());
        assertEquals(resumeId, response.resume().id());
        assertEquals(ParsingStatus.PENDING, response.resume().parsingStatus());
        assertEquals(ApplicationStatus.PENDING, response.status());
        assertNull(response.resume().parsedResume());
    }

    @Test
    void applyJob_whenCandidateAlreadyApplied_shouldThrowConflictException() {
        // Arrange
        Long candidateId = 1L;
        Long jobId = 10L;
        Long resumeId = 100L;

        User candidate = createCandidate(candidateId, true);

        Job openJob = createJob(jobId, JobStatus.OPEN);

        Resume resume = createResume(resumeId, candidate);

        when(jobRepository.findById(jobId)).thenReturn(Optional.of(openJob));
        when(resumeRepository.findByIdAndCandidate_IdAndDeletedAtIsNull(resumeId, candidateId))
                .thenReturn(Optional.of(resume));
        when(applicationRepository.existsByJob_IdAndCandidate_Id(jobId, candidateId))
                .thenReturn(true);

        ApplyJobRequest request = new ApplyJobRequest(resumeId);

        // Act
        ConflictException exception =
                assertThrows(
                        ConflictException.class,
                        () -> applicationService.applyJob(candidateId, jobId, request));

        // Assert
        assertEquals("Candidate has already applied to this job", exception.getMessage());
        verify(applicationRepository).existsByJob_IdAndCandidate_Id(jobId, candidateId);
        verify(applicationRepository, never()).save(any(Application.class));
        verifyNoInteractions(userRepository, userProfileRepository, parsedResumeRepository);
    }

    @Test
    void applyJob_whenJobCandidateConstraintLosesRace_shouldThrowExistingConflictException() {
        Long candidateId = 1L;
        Long jobId = 10L;
        Long resumeId = 100L;
        User candidate = createCandidate(candidateId, true);
        Job openJob = createJob(jobId, JobStatus.OPEN);
        Resume resume = createResume(resumeId, candidate);

        when(jobRepository.findById(jobId)).thenReturn(Optional.of(openJob));
        when(resumeRepository.findByIdAndCandidate_IdAndDeletedAtIsNull(resumeId, candidateId))
                .thenReturn(Optional.of(resume));
        when(applicationRepository.existsByJob_IdAndCandidate_Id(jobId, candidateId))
                .thenReturn(false);
        when(userRepository.findById(candidateId)).thenReturn(Optional.of(candidate));
        when(applicationRepository.saveAndFlush(any(Application.class)))
                .thenThrow(uniqueConstraintException("uc_applications_job_candidate"));

        ConflictException exception =
                assertThrows(
                        ConflictException.class,
                        () ->
                                applicationService.applyJob(
                                        candidateId, jobId, new ApplyJobRequest(resumeId)));

        assertEquals("Candidate has already applied to this job", exception.getMessage());
        verify(applicationRepository).saveAndFlush(any(Application.class));
    }

    @Test
    void applyJob_withInactiveCandidate_shouldThrowForbiddenActionException() {
        // Arrange
        Long candidateId = 1L;
        Long jobId = 10L;
        Long resumeId = 100L;

        User inactiveCandidate = createCandidate(candidateId, false);

        Job openJob = createJob(jobId, JobStatus.OPEN);

        Resume resume = createResume(resumeId, inactiveCandidate);

        when(jobRepository.findById(jobId)).thenReturn(Optional.of(openJob));
        when(resumeRepository.findByIdAndCandidate_IdAndDeletedAtIsNull(resumeId, candidateId))
                .thenReturn(Optional.of(resume));
        when(applicationRepository.existsByJob_IdAndCandidate_Id(jobId, candidateId))
                .thenReturn(false);
        when(userRepository.findById(candidateId)).thenReturn(Optional.of(inactiveCandidate));

        ApplyJobRequest request = new ApplyJobRequest(resumeId);

        // Act
        ForbiddenActionException exception =
                assertThrows(
                        ForbiddenActionException.class,
                        () -> applicationService.applyJob(candidateId, jobId, request));

        // Assert
        assertEquals("Inactive candidate cannot apply to jobs", exception.getMessage());
        verify(applicationRepository, never()).save(any(Application.class));
        verifyNoInteractions(userProfileRepository, parsedResumeRepository);
    }

    @Test
    void getApplicationsByJob_withJobNotOwnedByHr_shouldThrowNotFoundException() {
        // Arrange
        Long hrId = 2L;
        Long jobId = 10L;
        Pageable pageable = PageRequest.of(0, 10);

        when(jobRepository.findByIdAndHr_Id(jobId, hrId)).thenReturn(Optional.empty());

        // Act
        ResourceNotFoundException exception =
                assertThrows(
                        ResourceNotFoundException.class,
                        () -> applicationService.getApplicationsByJob(hrId, jobId, pageable));

        // Assert
        assertEquals("Job not found with id: 10", exception.getMessage());
        verify(jobRepository).findByIdAndHr_Id(jobId, hrId);
        verifyNoInteractions(applicationRepository);
    }

    @Test
    void getApplicationsByJob_withOwnedJob_shouldReturnPagedApplications() {
        // Arrange
        Long hrId = 2L;
        Long jobId = 10L;
        Pageable pageable = PageRequest.of(0, 10);

        User hr =
                User.builder()
                        .email("hr@example.com")
                        .passwordHash("hashed-password")
                        .role(UserRole.HR)
                        .isActive(true)
                        .build();
        hr.setId(hrId);

        Job openJob = createJob(jobId, JobStatus.OPEN);
        openJob.setHr(hr);

        ApplicationSummaryResponse summary =
                new ApplicationSummaryResponse(
                        1000L,
                        3L,
                        "Test Candidate",
                        "candidate@example.com",
                        100L,
                        "resume.pdf",
                        ApplicationStatus.PENDING,
                        Instant.parse("2026-08-31T03:00:00Z"));

        Page<ApplicationSummaryResponse> expectedPage =
                new PageImpl<>(List.of(summary), pageable, 1);

        when(jobRepository.findByIdAndHr_Id(jobId, hrId)).thenReturn(Optional.of(openJob));
        when(applicationRepository.findSummariesByJobId(jobId, pageable)).thenReturn(expectedPage);

        // Act
        Page<ApplicationSummaryResponse> result =
                applicationService.getApplicationsByJob(hrId, jobId, pageable);

        // Assert
        assertEquals(1, result.getTotalElements());
        assertEquals(summary, result.getContent().getFirst());
        assertEquals(0, result.getNumber());

        verify(jobRepository).findByIdAndHr_Id(jobId, hrId);
        verify(applicationRepository).findSummariesByJobId(jobId, pageable);
        verify(auditLogService).recordJobApplicationsView(hr, jobId, 1);
    }

    @Test
    void getApplicationDetail_withApplicationNotInHrJob_shouldThrowNotFoundException() {
        // Arrange
        Long hrId = 2L;
        Long jobId = 10L;
        Long applicationId = 1000L;

        when(applicationRepository.findByIdAndJob_IdAndJob_Hr_Id(applicationId, jobId, hrId))
                .thenReturn(Optional.empty());

        // Act
        ResourceNotFoundException exception =
                assertThrows(
                        ResourceNotFoundException.class,
                        () -> applicationService.getApplicationDetail(hrId, jobId, applicationId));

        // Assert
        assertEquals("Application not found with id: 1000", exception.getMessage());
        verify(applicationRepository).findByIdAndJob_IdAndJob_Hr_Id(applicationId, jobId, hrId);
        verifyNoInteractions(
                jobRepository,
                userRepository,
                userProfileRepository,
                resumeRepository,
                parsedResumeRepository,
                auditLogService);
    }

    @Test
    void getApplicationDetail_withOwnedApplicationAndParsedResume_shouldReturnDetail() {
        // Arrange
        Long hrId = 2L;
        Long candidateId = 3L;
        Long jobId = 10L;
        Long resumeId = 100L;
        Long applicationId = 1000L;

        User hr =
                User.builder()
                        .email("hr@example.com")
                        .passwordHash("hashed-password")
                        .role(UserRole.HR)
                        .isActive(true)
                        .build();
        hr.setId(hrId);

        User candidate = createCandidate(candidateId, true);

        Job job = createJob(jobId, JobStatus.OPEN);
        job.setHr(hr);

        Resume resume = createResume(resumeId, candidate);

        Application application =
                Application.builder().candidate(candidate).job(job).resume(resume).build();
        application.setId(applicationId);

        UserProfile profile =
                UserProfile.builder()
                        .user(candidate)
                        .fullName("Test Candidate")
                        .phoneNumber("0900000001")
                        .location("Ho Chi Minh City")
                        .build();

        ParsedResume parsedResume =
                ParsedResume.builder()
                        .resume(resume)
                        .fullName("Test Candidate")
                        .email("candidate@example.com")
                        .phoneNumber("0900000001")
                        .summary("Java backend developer")
                        .skills(JsonNodeFactory.instance.arrayNode().add("Java"))
                        .experiences(JsonNodeFactory.instance.arrayNode())
                        .educations(JsonNodeFactory.instance.arrayNode())
                        .rawText("Test Candidate Java backend developer")
                        .reviewStatus(ReviewStatus.PENDING_REVIEW)
                        .build();

        when(applicationRepository.findByIdAndJob_IdAndJob_Hr_Id(applicationId, jobId, hrId))
                .thenReturn(Optional.of(application));
        when(userProfileRepository.findByUser_Id(candidateId)).thenReturn(Optional.of(profile));
        when(parsedResumeRepository.findByResume_Id(resumeId))
                .thenReturn(Optional.of(parsedResume));

        // Act
        var response = applicationService.getApplicationDetail(hrId, jobId, applicationId);

        // Assert
        assertEquals(applicationId, response.id());
        assertEquals(jobId, response.job().id());
        assertEquals("Backend Developer", response.job().title());
        assertEquals(candidateId, response.candidate().id());
        assertEquals("Test Candidate", response.candidate().fullName());
        assertEquals(resumeId, response.resume().id());

        assertNotNull(response.resume().parsedResume());
        assertEquals("Java backend developer", response.resume().parsedResume().summary());
        assertEquals(ReviewStatus.PENDING_REVIEW, response.resume().parsedResume().reviewStatus());
        assertEquals("Java", response.resume().parsedResume().skills().get(0).asText());

        verify(applicationRepository).findByIdAndJob_IdAndJob_Hr_Id(applicationId, jobId, hrId);
        verify(userProfileRepository).findByUser_Id(candidateId);
        verify(parsedResumeRepository).findByResume_Id(resumeId);
        verify(auditLogService).recordApplicationView(hr, applicationId, jobId);
    }

    @Test
    void getResumeFileForHr_withOwnedApplication_shouldOpenStoredFileAndWriteAudit()
            throws Exception {
        // Arrange
        Long hrId = 2L;
        Long candidateId = 3L;
        Long jobId = 10L;
        Long resumeId = 100L;
        Long applicationId = 1000L;
        byte[] expectedContent = "%PDF-1.4 demo resume".getBytes(StandardCharsets.UTF_8);

        User hr =
                User.builder()
                        .email("hr@example.com")
                        .passwordHash("hashed-password")
                        .role(UserRole.HR)
                        .isActive(true)
                        .build();
        hr.setId(hrId);

        User candidate = createCandidate(candidateId, true);
        Job job = createJob(jobId, JobStatus.OPEN);
        job.setHr(hr);
        Resume resume = createResume(resumeId, candidate);
        Application application =
                Application.builder().candidate(candidate).job(job).resume(resume).build();
        application.setId(applicationId);

        when(applicationRepository.findByIdAndJob_IdAndJob_Hr_Id(applicationId, jobId, hrId))
                .thenReturn(Optional.of(application));
        when(storageService.download(resume.getFilePath()))
                .thenReturn(new ByteArrayInputStream(expectedContent));

        // Act
        var file = applicationService.getResumeFileForHr(hrId, jobId, applicationId);

        // Assert
        assertEquals("resume.pdf", file.fileName());
        assertEquals(1024L, file.fileSize());
        assertArrayEquals(expectedContent, file.content().readAllBytes());
        verify(storageService).download(resume.getFilePath());
        verify(auditLogService).recordResumeView(hr, resumeId, applicationId, jobId);
    }

    @Test
    void getResumeFileForHr_withApplicationOutsideHrJob_shouldNotOpenStoredFile() {
        // Arrange
        Long hrId = 2L;
        Long jobId = 10L;
        Long applicationId = 1000L;
        when(applicationRepository.findByIdAndJob_IdAndJob_Hr_Id(applicationId, jobId, hrId))
                .thenReturn(Optional.empty());

        // Act
        ResourceNotFoundException exception =
                assertThrows(
                        ResourceNotFoundException.class,
                        () -> applicationService.getResumeFileForHr(hrId, jobId, applicationId));

        // Assert
        assertEquals("Application not found with id: 1000", exception.getMessage());
        verifyNoInteractions(storageService, auditLogService);
    }

    private DataIntegrityViolationException uniqueConstraintException(String constraintName) {
        return new DataIntegrityViolationException(
                "duplicate",
                new ConstraintViolationException(
                        "duplicate", new SQLException("duplicate", "23505"), constraintName));
    }
}
