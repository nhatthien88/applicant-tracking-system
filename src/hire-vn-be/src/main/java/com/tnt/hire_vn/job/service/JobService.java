package com.tnt.hire_vn.job.service;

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
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class JobService {
    private final JobRepository jobRepository;
    private final UserRepository userRepository;

    /**
     * Returns open jobs visible to candidates.
     *
     * @param pageable pagination and sorting options
     * @return paged open job responses
     */
    @Transactional(readOnly = true)
    public Page<JobResponse> getAllOpenJobs(Pageable pageable) {
        return jobRepository.findByJobStatus(JobStatus.OPEN, pageable).map(this::toJobResponse);
    }

    /**
     * Returns detail of an open job visible to candidates.
     *
     * @param jobId job id to find
     * @return job detail response
     * @throws ResourceNotFoundException when the job does not exist or is not open
     */
    @Transactional(readOnly = true)
    public JobResponse getJobDetail(Long jobId) {
        Job job =
                jobRepository
                        .findByIdAndJobStatus(jobId, JobStatus.OPEN)
                        .orElseThrow(() -> new ResourceNotFoundException("Job", jobId));
        return toJobResponse(job);
    }

    /**
     * Creates a job for an active HR account.
     *
     * @param hrId HR user id creating the job
     * @param request job creation data
     * @return created job response
     * @throws ResourceNotFoundException when the HR user does not exist
     * @throws ForbiddenActionException when the user is not HR or the account is inactive
     */
    @Transactional
    public JobResponse createJob(Long hrId, CreateJobRequest request) {
        User hr =
                userRepository
                        .findById(hrId)
                        .orElseThrow(() -> new ResourceNotFoundException("Hr", hrId));

        if (hr.getRole() != UserRole.HR) {
            throw new ForbiddenActionException("Only Hr user can create jobs");
        }
        if (!hr.isActive()) {
            throw new ForbiddenActionException("Inactive HR account cannot create jobs");
        }

        Job job =
                Job.builder()
                        .hr(hr)
                        .title(request.title().trim())
                        .description(request.description().trim())
                        .requirements(request.requirements().trim())
                        .benefits(normalizeNullableText(request.benefits()))
                        .location(request.location().trim())
                        .deadline(request.deadline())
                        .jobStatus(JobStatus.DRAFT)
                        .build();

        Job savedJob = jobRepository.save(job);

        return toJobResponse(savedJob);
    }

    /**
     * Returns jobs created by an HR user.
     *
     * @param hrId HR user id
     * @param pageable pagination and sorting options
     * @return paged job responses
     */
    @Transactional(readOnly = true)
    public Page<JobResponse> getMyJobs(Long hrId, Pageable pageable) {
        return jobRepository.findByHr_Id(hrId, pageable).map(this::toJobResponse);
    }

    /**
     * Returns detail of a job owned by an HR user.
     *
     * @param hrId HR user id
     * @param jobId job id to find
     * @return job detail response
     * @throws ResourceNotFoundException when the job does not exist or is not owned by the HR user
     */
    @Transactional(readOnly = true)
    public JobResponse getMyJobDetail(Long hrId, Long jobId) {
        Job job =
                jobRepository
                        .findByIdAndHr_Id(jobId, hrId)
                        .orElseThrow(() -> new ResourceNotFoundException("Job", jobId));
        return toJobResponse(job);
    }

    /**
     * Updates the content of a non-closed job owned by an HR user.
     *
     * @param hrId authenticated HR user id
     * @param jobId job id to update
     * @param request complete replacement values for the job content
     * @return updated job response
     * @throws BadRequestException when the job has already been closed
     * @throws ConflictException when the request version is stale
     * @throws ResourceNotFoundException when the job does not exist or is not owned by the HR user
     */
    @Transactional
    public JobResponse updateJob(Long hrId, Long jobId, UpdateJobRequest request) {
        Job job = getOwnedJob(hrId, jobId);
        requireCurrentVersion(job, request.version());
        if (job.getJobStatus() == JobStatus.CLOSED) {
            throw new BadRequestException("Closed jobs cannot be edited");
        }

        job.setTitle(request.title().trim());
        job.setDescription(request.description().trim());
        job.setRequirements(request.requirements().trim());
        job.setBenefits(normalizeNullableText(request.benefits()));
        job.setLocation(request.location().trim());
        job.setDeadline(request.deadline());

        return toJobResponse(jobRepository.saveAndFlush(job));
    }

    /**
     * Changes an HR-owned job through the documented draft, open, paused, and closed lifecycle.
     *
     * @param hrId authenticated HR user id
     * @param jobId job id to update
     * @param request requested target status
     * @return job response with its current status
     * @throws BadRequestException when the requested transition is not permitted
     * @throws ConflictException when the request version is stale
     * @throws ResourceNotFoundException when the job does not exist or is not owned by the HR user
     */
    @Transactional
    public JobResponse updateJobStatus(Long hrId, Long jobId, UpdateJobStatusRequest request) {
        Job job = getOwnedJob(hrId, jobId);
        JobStatus currentStatus = job.getJobStatus();
        JobStatus requestedStatus = request.status();
        requireCurrentVersion(job, request.version());

        if (currentStatus == requestedStatus) {
            return toJobResponse(job);
        }
        if (!isAllowedStatusTransition(currentStatus, requestedStatus)) {
            throw new BadRequestException(
                    "Job status cannot change from %s to %s"
                            .formatted(currentStatus, requestedStatus));
        }

        // BR-01: Candidates can apply only while an HR has explicitly opened the job.
        job.setJobStatus(requestedStatus);
        return toJobResponse(jobRepository.saveAndFlush(job));
    }

    private JobResponse toJobResponse(Job job) {
        return new JobResponse(
                job.getId(),
                job.getHr().getId(),
                job.getTitle(),
                job.getDescription(),
                job.getRequirements(),
                job.getBenefits(),
                job.getLocation(),
                job.getDeadline(),
                job.getJobStatus(),
                job.getVersion(),
                job.getCreatedAt(),
                job.getUpdatedAt());
    }

    private Job getOwnedJob(Long hrId, Long jobId) {
        return jobRepository
                .findByIdAndHr_Id(jobId, hrId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", jobId));
    }

    private boolean isAllowedStatusTransition(JobStatus currentStatus, JobStatus requestedStatus) {
        return switch (currentStatus) {
            case DRAFT -> requestedStatus == JobStatus.OPEN || requestedStatus == JobStatus.CLOSED;
            case OPEN -> requestedStatus == JobStatus.PAUSED || requestedStatus == JobStatus.CLOSED;
            case PAUSED -> requestedStatus == JobStatus.OPEN || requestedStatus == JobStatus.CLOSED;
            case CLOSED -> false;
        };
    }

    private void requireCurrentVersion(Job job, Long requestedVersion) {
        if (!Objects.equals(job.getVersion(), requestedVersion)) {
            throw new ConflictException("Job has been updated. Reload it before saving changes.");
        }
    }

    private String normalizeNullableText(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
