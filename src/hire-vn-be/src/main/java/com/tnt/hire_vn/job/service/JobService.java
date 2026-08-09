package com.tnt.hire_vn.job.service;

import com.tnt.hire_vn.common.exception.ForbiddenActionException;
import com.tnt.hire_vn.common.exception.ResourceNotFoundException;
import com.tnt.hire_vn.job.dto.CreateJobRequest;
import com.tnt.hire_vn.job.dto.JobResponse;
import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.job.enums.JobStatus;
import com.tnt.hire_vn.job.repository.JobRepository;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserRepository;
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
                job.getCreatedAt(),
                job.getUpdatedAt());
    }

    private String normalizeNullableText(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
