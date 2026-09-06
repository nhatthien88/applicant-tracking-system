package com.tnt.hire_vn.job.dto;

import com.tnt.hire_vn.job.enums.JobStatus;
import java.time.Instant;
import java.time.LocalDate;

public record JobResponse(
        Long id,
        Long hrId,
        String title,
        String description,
        String requirements,
        String benefits,
        String location,
        LocalDate deadline,
        JobStatus jobStatus,
        Long version,
        Instant createdAt,
        Instant updatedAt) {}
