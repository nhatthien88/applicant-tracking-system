package com.tnt.hire_vn.matching.dto.request;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import java.math.BigDecimal;

public record UpdateMatchingConfigRequest(
        @NotNull @PositiveOrZero Long version,
        @NotNull @DecimalMin("0.00") @DecimalMax("100.00") BigDecimal skillsWeight,
        @NotNull @DecimalMin("0.00") @DecimalMax("100.00") BigDecimal experienceWeight,
        @NotNull @DecimalMin("0.00") @DecimalMax("100.00") BigDecimal educationWeight,
        @NotNull @DecimalMin("0.00") @DecimalMax("100.00") BigDecimal strongThreshold,
        @NotNull @DecimalMin("0.00") @DecimalMax("100.00") BigDecimal potentialThreshold) {}
