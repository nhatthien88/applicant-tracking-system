package com.tnt.hire_vn.matching.dto.response;

import java.math.BigDecimal;

public record MatchingConfigResponse(
        Long version,
        BigDecimal skillsWeight,
        BigDecimal experienceWeight,
        BigDecimal educationWeight,
        BigDecimal strongThreshold,
        BigDecimal potentialThreshold) {}
