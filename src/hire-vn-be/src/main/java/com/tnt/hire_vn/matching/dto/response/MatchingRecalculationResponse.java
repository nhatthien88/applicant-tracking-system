package com.tnt.hire_vn.matching.dto.response;

import java.time.Instant;

public record MatchingRecalculationResponse(
        int eligibleApplicationCount, int recalculatedCount, Instant calculatedAt) {}
