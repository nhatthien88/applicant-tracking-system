package com.tnt.hire_vn.matching.dto.response;

import com.tnt.hire_vn.matching.enums.MatchingRecalculationJobStatus;
import java.time.Instant;

public record MatchingRecalculationJobResponse(
        Long id,
        Long jobId,
        MatchingRecalculationJobStatus status,
        Integer eligibleApplicationCount,
        Integer recalculatedCount,
        Instant startedAt,
        Instant completedAt,
        String errorCode) {}
