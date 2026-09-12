package com.tnt.hire_vn.matching.service;

import com.tnt.hire_vn.common.exception.ConflictException;
import com.tnt.hire_vn.common.exception.ResourceNotFoundException;
import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.job.repository.JobRepository;
import com.tnt.hire_vn.matching.dto.response.MatchingRecalculationJobResponse;
import com.tnt.hire_vn.matching.dto.response.MatchingRecalculationResponse;
import com.tnt.hire_vn.matching.entity.MatchingRecalculationJob;
import com.tnt.hire_vn.matching.enums.MatchingRecalculationJobStatus;
import com.tnt.hire_vn.matching.repository.MatchingRecalculationJobRepository;
import java.time.Clock;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class MatchingRecalculationJobService {
    private static final List<MatchingRecalculationJobStatus> ACTIVE_STATUSES =
            List.of(
                    MatchingRecalculationJobStatus.QUEUED,
                    MatchingRecalculationJobStatus.PROCESSING);

    private final MatchingRecalculationJobRepository matchingRecalculationJobRepository;
    private final JobRepository jobRepository;
    private final Clock clock;

    /** Queues a matching recalculation for an HR-owned job. */
    @Transactional
    public MatchingRecalculationJobResponse enqueue(Long hrId, Long jobId) {
        Job job =
                jobRepository
                        .findByIdAndHr_Id(jobId, hrId)
                        .orElseThrow(() -> new ResourceNotFoundException("Job", jobId));
        if (matchingRecalculationJobRepository.existsByJob_IdAndStatusIn(jobId, ACTIVE_STATUSES)) {
            throw new ConflictException("A matching recalculation is already in progress");
        }
        return toResponse(createQueuedJob(job));
    }

    /**
     * Queues matching after a successful HR resume review, or returns the active job for the same
     * recruitment position when another review already queued one.
     *
     * @param hrId authenticated HR user identifier
     * @param jobId reviewed application's job identifier
     * @return an active matching recalculation job for the reviewed position
     * @throws ResourceNotFoundException when the HR does not own the job
     */
    @Transactional
    public MatchingRecalculationJobResponse enqueueAfterResumeReview(Long hrId, Long jobId) {
        // BR-03: serialize review-triggered matching per job and wait for the review transaction.
        Job job =
                jobRepository
                        .findByIdAndHr_IdForUpdate(jobId, hrId)
                        .orElseThrow(() -> new ResourceNotFoundException("Job", jobId));
        return matchingRecalculationJobRepository
                .findFirstByJob_IdAndStatusInOrderByCreatedAtDesc(jobId, ACTIVE_STATUSES)
                .map(this::toResponse)
                .orElseGet(() -> toResponse(createQueuedJob(job)));
    }

    /** Returns one recalculation job only when it belongs to the authenticated HR. */
    @Transactional(readOnly = true)
    public MatchingRecalculationJobResponse getForHr(Long hrId, Long recalculationJobId) {
        return matchingRecalculationJobRepository
                .findByIdAndJob_Hr_IdWithJob(recalculationJobId, hrId)
                .map(this::toResponse)
                .orElseThrow(
                        () ->
                                new ResourceNotFoundException(
                                        "Matching recalculation job", recalculationJobId));
    }

    /** Claims the oldest queued recalculation for one worker. */
    @Transactional
    public Optional<Long> claimNextQueuedJob() {
        return matchingRecalculationJobRepository
                .findNextJobsForUpdate(MatchingRecalculationJobStatus.QUEUED, PageRequest.of(0, 1))
                .stream()
                .findFirst()
                .map(
                        recalculationJob -> {
                            recalculationJob.setStatus(MatchingRecalculationJobStatus.PROCESSING);
                            recalculationJob.setStartedAt(clock.instant());
                            return recalculationJob.getId();
                        });
    }

    /** Loads the job ID for a worker-owned processing task. */
    @Transactional(readOnly = true)
    public Long getJobIdForProcessingJob(Long recalculationJobId) {
        MatchingRecalculationJob recalculationJob =
                matchingRecalculationJobRepository
                        .findByIdWithJob(recalculationJobId)
                        .orElseThrow(
                                () ->
                                        new ResourceNotFoundException(
                                                "Matching recalculation job", recalculationJobId));
        if (recalculationJob.getStatus() != MatchingRecalculationJobStatus.PROCESSING) {
            throw new IllegalStateException("Matching recalculation job is not processing");
        }
        return recalculationJob.getJob().getId();
    }

    /** Marks a processing recalculation successful with its persisted result count. */
    @Transactional
    public void completeSuccessfully(
            Long recalculationJobId, MatchingRecalculationResponse response) {
        matchingRecalculationJobRepository
                .findByIdWithJobForUpdate(recalculationJobId)
                .ifPresent(
                        recalculationJob -> {
                            if (recalculationJob.getStatus()
                                    == MatchingRecalculationJobStatus.PROCESSING) {
                                recalculationJob.setStatus(
                                        MatchingRecalculationJobStatus.SUCCEEDED);
                                recalculationJob.setEligibleApplicationCount(
                                        response.eligibleApplicationCount());
                                recalculationJob.setRecalculatedCount(response.recalculatedCount());
                                recalculationJob.setCompletedAt(clock.instant());
                                recalculationJob.setErrorCode(null);
                            }
                        });
    }

    /** Records a safe failure code when embedding or recalculation cannot complete. */
    @Transactional
    public void completeFailed(Long recalculationJobId, String errorCode) {
        matchingRecalculationJobRepository
                .findByIdWithJobForUpdate(recalculationJobId)
                .ifPresent(
                        recalculationJob -> {
                            if (recalculationJob.getStatus()
                                    == MatchingRecalculationJobStatus.PROCESSING) {
                                recalculationJob.setStatus(MatchingRecalculationJobStatus.FAILED);
                                recalculationJob.setCompletedAt(clock.instant());
                                recalculationJob.setErrorCode(errorCode);
                            }
                        });
    }

    private MatchingRecalculationJobResponse toResponse(MatchingRecalculationJob recalculationJob) {
        return new MatchingRecalculationJobResponse(
                recalculationJob.getId(),
                recalculationJob.getJob().getId(),
                recalculationJob.getStatus(),
                recalculationJob.getEligibleApplicationCount(),
                recalculationJob.getRecalculatedCount(),
                recalculationJob.getStartedAt(),
                recalculationJob.getCompletedAt(),
                recalculationJob.getErrorCode());
    }

    private MatchingRecalculationJob createQueuedJob(Job job) {
        return matchingRecalculationJobRepository.saveAndFlush(
                MatchingRecalculationJob.builder().job(job).requestedBy(job.getHr()).build());
    }
}
