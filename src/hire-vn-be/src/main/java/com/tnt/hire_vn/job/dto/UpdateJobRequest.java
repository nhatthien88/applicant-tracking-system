package com.tnt.hire_vn.job.dto;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record UpdateJobRequest(
        @NotNull(message = "Job version is required") @PositiveOrZero Long version,
        @NotBlank(message = "Title is required")
                @Size(max = 255, message = "Title must not exceed 255 characters")
                String title,
        @NotBlank(message = "Description is required") String description,
        @NotBlank(message = "Requirements are required") String requirements,
        String benefits,
        @NotBlank(message = "Location is required")
                @Size(max = 255, message = "Location must not exceed 255 characters")
                String location,
        @NotNull(message = "Deadline is required")
                @FutureOrPresent(message = "Deadline must be today or in the future")
                LocalDate deadline) {}
