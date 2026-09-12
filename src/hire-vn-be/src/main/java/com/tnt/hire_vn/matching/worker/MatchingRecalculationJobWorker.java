package com.tnt.hire_vn.matching.worker;

import com.tnt.hire_vn.matching.dto.response.MatchingRecalculationResponse;
import com.tnt.hire_vn.matching.service.MatchingRecalculationJobService;
import com.tnt.hire_vn.matching.service.MatchingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(
        name = "matching.worker.enabled",
        havingValue = "true",
        matchIfMissing = true)
@RequiredArgsConstructor
@Slf4j
public class MatchingRecalculationJobWorker {
    private final MatchingRecalculationJobService matchingRecalculationJobService;
    private final MatchingService matchingService;

    @Scheduled(fixedDelayString = "${matching.worker.fixed-delay-ms:5000}")
    public void processNextQueuedJob() {
        matchingRecalculationJobService.claimNextQueuedJob().ifPresent(this::processJob);
    }

    private void processJob(Long recalculationJobId) {
        try {
            Long jobId =
                    matchingRecalculationJobService.getJobIdForProcessingJob(recalculationJobId);
            MatchingRecalculationResponse response =
                    matchingService.recalculateMatchesForWorker(jobId);
            matchingRecalculationJobService.completeSuccessfully(recalculationJobId, response);
        } catch (RuntimeException exception) {
            matchingRecalculationJobService.completeFailed(
                    recalculationJobId, "MATCHING_RECALCULATION_FAILED");
            log.warn(
                    "Matching recalculation job failed: jobId={}, exceptionType={}",
                    recalculationJobId,
                    exception.getClass().getSimpleName());
        }
    }
}
