package com.tnt.hire_vn.job.dto;

import com.tnt.hire_vn.job.enums.JobStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

public record UpdateJobStatusRequest(
        @NotNull(message = "Job version is required") @PositiveOrZero Long version,
        @NotNull(message = "Job status is required") JobStatus status) {}
