package com.tnt.hire_vn.job.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.tnt.hire_vn.common.exception.BadRequestException;
import com.tnt.hire_vn.common.exception.ConflictException;
import com.tnt.hire_vn.common.exception.ForbiddenActionException;
import com.tnt.hire_vn.common.exception.ResourceNotFoundException;
import com.tnt.hire_vn.job.dto.CreateJobRequest;
import com.tnt.hire_vn.job.dto.JobResponse;
import com.tnt.hire_vn.job.dto.UpdateJobRequest;
import com.tnt.hire_vn.job.dto.UpdateJobStatusRequest;
import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.job.enums.JobStatus;
import com.tnt.hire_vn.job.repository.JobRepository;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

@ExtendWith(MockitoExtension.class)
class JobServiceTest {

    private User createUser(Long userId, UserRole role, boolean isActive) {
        User user =
                User.builder()
                        .email("user-" + userId + "@example.com")
                        .passwordHash("hashed-password")
                        .role(role)
                        .isActive(isActive)
                        .build();
        user.setId(userId);
        return user;
    }

    private Job createJob(Long jobId, User hr, JobStatus jobStatus) {
        Job job =
                Job.builder()
                        .hr(hr)
                        .title("Backend Developer")
                        .description("Build ATS backend")
                        .requirements("Java and Spring Boot")
                        .benefits("Health insurance")
                        .location("Ho Chi Minh City")
                        .deadline(LocalDate.of(2026, 9, 30))
                        .jobStatus(jobStatus)
                        .build();
        job.setId(jobId);
        job.setVersion(0L);
        return job;
    }

    private CreateJobRequest createValidRequest() {
        return new CreateJobRequest(
                "Backend Developer",
                "Build ATS backend",
                "Java and Spring Boot",
                null,
                "Ho Chi Minh City",
                LocalDate.of(2026, 9, 30));
    }

    @Mock private JobRepository jobRepository;

    @Mock private UserRepository userRepository;

    @InjectMocks private JobService jobService;

    @Test
    void createJob_withActiveHr_shouldCreateDraftJob() {
        // Arrange
        Long hrId = 1L;
        LocalDate deadline = LocalDate.of(2026, 9, 30);
        User hr = createUser(hrId, UserRole.HR, true);

        CreateJobRequest request =
                new CreateJobRequest(
                        " Backend Developer ",
                        " Build ATS backend ",
                        " Java and Spring Boot ",
                        " ",
                        " Ho Chi Minh City ",
                        deadline);

        when(userRepository.findById(hrId)).thenReturn(Optional.of(hr));
        when(jobRepository.save(any(Job.class)))
                .thenAnswer(
                        invocation -> {
                            Job job = invocation.getArgument(0);
                            job.setId(10L);
                            return job;
                        });
        // Act
        JobResponse response = jobService.createJob(hrId, request);

        // Assert
        ArgumentCaptor<Job> jobCaptor = ArgumentCaptor.forClass(Job.class);
        verify(jobRepository).save(jobCaptor.capture());

        Job savedJob = jobCaptor.getValue();
        assertEquals(hr, savedJob.getHr());
        assertEquals("Backend Developer", savedJob.getTitle());
        assertEquals("Build ATS backend", savedJob.getDescription());
        assertEquals("Java and Spring Boot", savedJob.getRequirements());
        assertNull(savedJob.getBenefits());
        assertEquals("Ho Chi Minh City", savedJob.getLocation());
        assertEquals(deadline, savedJob.getDeadline());
        assertEquals(JobStatus.DRAFT, savedJob.getJobStatus());

        assertEquals(10L, response.id());
        assertEquals(hrId, response.hrId());
        assertEquals("Backend Developer", response.title());
        assertEquals(JobStatus.DRAFT, response.jobStatus());
    }

    @Test
    void createJob_withInactiveHr_shouldThrowForbiddenActionException() {
        // Arrange
        Long hrId = 2L;
        User inactiveHr = createUser(hrId, UserRole.HR, false);

        CreateJobRequest request = createValidRequest();

        when(userRepository.findById(hrId)).thenReturn(Optional.of(inactiveHr));

        ForbiddenActionException exception =
                assertThrows(
                        ForbiddenActionException.class, () -> jobService.createJob(hrId, request));

        assertEquals("Inactive HR account cannot create jobs", exception.getMessage());
        verify(jobRepository, never()).save(any(Job.class));
    }

    @Test
    void createJob_withCandidateUser_shouldThrowForbiddenActionException() {
        // Arrange
        Long candidateId = 3L;
        User candidate = createUser(candidateId, UserRole.CANDIDATE, true);

        CreateJobRequest request = createValidRequest();

        when(userRepository.findById(candidateId)).thenReturn(Optional.of(candidate));

        ForbiddenActionException exception =
                assertThrows(
                        ForbiddenActionException.class,
                        () -> jobService.createJob(candidateId, request));

        assertEquals("Only Hr user can create jobs", exception.getMessage());
        verify(jobRepository, never()).save(any(Job.class));
    }

    @Test
    void getAllOpenJobs_shouldReturnMappedPage() {
        // Arrange
        Long hrId = 1L;
        Long jobId = 10L;
        Pageable pageable = PageRequest.of(0, 10);

        User hr = createUser(hrId, UserRole.HR, true);
        Job openJob = createJob(jobId, hr, JobStatus.OPEN);
        Page<Job> openJobs = new PageImpl<>(List.of(openJob), pageable, 1);

        when(jobRepository.findByJobStatus(JobStatus.OPEN, pageable)).thenReturn(openJobs);

        // Act
        Page<JobResponse> result = jobService.getAllOpenJobs(pageable);

        // Assert
        assertEquals(1, result.getTotalElements());

        JobResponse response = result.getContent().getFirst();
        assertEquals(jobId, response.id());
        assertEquals(hrId, response.hrId());
        assertEquals("Backend Developer", response.title());
        assertEquals(JobStatus.OPEN, response.jobStatus());

        verify(jobRepository).findByJobStatus(JobStatus.OPEN, pageable);
    }

    @Test
    void getJobDetail_withOpenJob_shouldReturnJobResponse() {
        // Arrange
        Long hrId = 1L;
        Long jobId = 10L;

        User hr = createUser(hrId, UserRole.HR, true);
        Job openJob = createJob(jobId, hr, JobStatus.OPEN);

        when(jobRepository.findByIdAndJobStatus(jobId, JobStatus.OPEN))
                .thenReturn(Optional.of(openJob));

        // Act
        JobResponse response = jobService.getJobDetail(jobId);

        // Assert
        assertEquals(jobId, response.id());
        assertEquals(hrId, response.hrId());
        assertEquals("Backend Developer", response.title());
        assertEquals(JobStatus.OPEN, response.jobStatus());

        verify(jobRepository).findByIdAndJobStatus(jobId, JobStatus.OPEN);
    }

    @Test
    void getJobDetail_withMissingOrClosedJob_shouldThrowResourceNotFoundException() {
        // Arrange
        Long jobId = 10L;

        when(jobRepository.findByIdAndJobStatus(jobId, JobStatus.OPEN))
                .thenReturn(Optional.empty());

        // Act
        ResourceNotFoundException exception =
                assertThrows(ResourceNotFoundException.class, () -> jobService.getJobDetail(jobId));

        // Assert
        assertEquals("Job not found with id: 10", exception.getMessage());
        verify(jobRepository).findByIdAndJobStatus(jobId, JobStatus.OPEN);
    }

    @Test
    void getMyJobs_shouldReturnMappedPageForHr() {
        // Arrange
        Long hrId = 1L;
        Long jobId = 10L;
        Pageable pageable = PageRequest.of(0, 10);

        User hr = createUser(hrId, UserRole.HR, true);
        Job job = createJob(jobId, hr, JobStatus.OPEN);
        Page<Job> jobs = new PageImpl<>(List.of(job), pageable, 1);

        when(jobRepository.findByHr_Id(hrId, pageable)).thenReturn(jobs);

        // Act
        Page<JobResponse> result = jobService.getMyJobs(hrId, pageable);

        // Assert
        assertEquals(1, result.getTotalElements());

        JobResponse response = result.getContent().getFirst();
        assertEquals(jobId, response.id());
        assertEquals(hrId, response.hrId());
        assertEquals("Backend Developer", response.title());

        verify(jobRepository).findByHr_Id(hrId, pageable);
    }

    @Test
    void getMyJobDetail_withOwnedJob_shouldReturnJobResponse() {
        // Arrange
        Long hrId = 1L;
        Long jobId = 10L;

        User hr = createUser(hrId, UserRole.HR, true);
        Job job = createJob(jobId, hr, JobStatus.OPEN);

        when(jobRepository.findByIdAndHr_Id(jobId, hrId)).thenReturn(Optional.of(job));

        // Act
        JobResponse response = jobService.getMyJobDetail(hrId, jobId);

        // Assert
        assertEquals(jobId, response.id());
        assertEquals(hrId, response.hrId());
        assertEquals("Backend Developer", response.title());
        assertEquals(JobStatus.OPEN, response.jobStatus());

        verify(jobRepository).findByIdAndHr_Id(jobId, hrId);
    }

    @Test
    void getMyJobDetail_withJobNotOwnedByHr_shouldThrowResourceNotFoundException() {
        // Arrange
        Long hrId = 1L;
        Long jobId = 10L;

        when(jobRepository.findByIdAndHr_Id(jobId, hrId)).thenReturn(Optional.empty());

        // Act
        ResourceNotFoundException exception =
                assertThrows(
                        ResourceNotFoundException.class,
                        () -> jobService.getMyJobDetail(hrId, jobId));

        // Assert
        assertEquals("Job not found with id: 10", exception.getMessage());
        verify(jobRepository).findByIdAndHr_Id(jobId, hrId);
    }

    @Test
    void createJob_withMissingHr_shouldThrowResourceNotFoundException() {
        // Arrange
        Long hrId = 1L;
        CreateJobRequest request = createValidRequest();

        when(userRepository.findById(hrId)).thenReturn(Optional.empty());

        // Act
        ResourceNotFoundException exception =
                assertThrows(
                        ResourceNotFoundException.class, () -> jobService.createJob(hrId, request));

        // Assert
        assertEquals("Hr not found with id: 1", exception.getMessage());
        verify(userRepository).findById(hrId);
        verify(jobRepository, never()).save(any(Job.class));
    }

    @Test
    void updateJobStatus_shouldAllowDocumentedLifecycleTransitions() {
        Long hrId = 1L;
        Long jobId = 10L;
        User hr = createUser(hrId, UserRole.HR, true);
        Job job = createJob(jobId, hr, JobStatus.DRAFT);

        when(jobRepository.findByIdAndHr_Id(jobId, hrId)).thenReturn(Optional.of(job));
        when(jobRepository.saveAndFlush(job))
                .thenAnswer(
                        invocation -> {
                            job.setVersion(job.getVersion() + 1);
                            return job;
                        });

        JobResponse opened =
                jobService.updateJobStatus(
                        hrId, jobId, new UpdateJobStatusRequest(0L, JobStatus.OPEN));
        JobResponse paused =
                jobService.updateJobStatus(
                        hrId, jobId, new UpdateJobStatusRequest(1L, JobStatus.PAUSED));
        JobResponse reopened =
                jobService.updateJobStatus(
                        hrId, jobId, new UpdateJobStatusRequest(2L, JobStatus.OPEN));
        JobResponse closed =
                jobService.updateJobStatus(
                        hrId, jobId, new UpdateJobStatusRequest(3L, JobStatus.CLOSED));

        assertEquals(JobStatus.OPEN, opened.jobStatus());
        assertEquals(JobStatus.PAUSED, paused.jobStatus());
        assertEquals(JobStatus.OPEN, reopened.jobStatus());
        assertEquals(JobStatus.CLOSED, closed.jobStatus());
        verify(jobRepository, org.mockito.Mockito.times(4)).saveAndFlush(job);
    }

    @Test
    void updateJobStatus_whenClosedJobIsReopened_shouldRejectTransition() {
        Long hrId = 1L;
        Long jobId = 10L;
        User hr = createUser(hrId, UserRole.HR, true);
        Job job = createJob(jobId, hr, JobStatus.CLOSED);

        when(jobRepository.findByIdAndHr_Id(jobId, hrId)).thenReturn(Optional.of(job));

        BadRequestException exception =
                assertThrows(
                        BadRequestException.class,
                        () ->
                                jobService.updateJobStatus(
                                        hrId,
                                        jobId,
                                        new UpdateJobStatusRequest(0L, JobStatus.OPEN)));

        assertEquals("Job status cannot change from CLOSED to OPEN", exception.getMessage());
        verify(jobRepository, never()).save(any(Job.class));
    }

    @Test
    void updateJob_whenClosedJob_shouldRejectContentChanges() {
        Long hrId = 1L;
        Long jobId = 10L;
        User hr = createUser(hrId, UserRole.HR, true);
        Job job = createJob(jobId, hr, JobStatus.CLOSED);
        UpdateJobRequest request =
                new UpdateJobRequest(
                        0L,
                        "Updated title",
                        "Updated description",
                        "Updated requirements",
                        null,
                        "Da Nang",
                        LocalDate.of(2026, 10, 1));

        when(jobRepository.findByIdAndHr_Id(jobId, hrId)).thenReturn(Optional.of(job));

        BadRequestException exception =
                assertThrows(
                        BadRequestException.class,
                        () -> jobService.updateJob(hrId, jobId, request));

        assertEquals("Closed jobs cannot be edited", exception.getMessage());
        verify(jobRepository, never()).save(any(Job.class));
    }

    @Test
    void updateJobStatus_withStaleVersion_shouldThrowConflictException() {
        Long hrId = 1L;
        Long jobId = 10L;
        User hr = createUser(hrId, UserRole.HR, true);
        Job job = createJob(jobId, hr, JobStatus.DRAFT);
        job.setVersion(2L);

        when(jobRepository.findByIdAndHr_Id(jobId, hrId)).thenReturn(Optional.of(job));

        ConflictException exception =
                assertThrows(
                        ConflictException.class,
                        () ->
                                jobService.updateJobStatus(
                                        hrId,
                                        jobId,
                                        new UpdateJobStatusRequest(1L, JobStatus.OPEN)));

        assertEquals(
                "Job has been updated. Reload it before saving changes.", exception.getMessage());
        verify(jobRepository, never()).saveAndFlush(any(Job.class));
    }
}
