package com.tnt.hire_vn.application.dto.response;

import com.tnt.hire_vn.application.enums.ApplicationStatus;
import java.time.Instant;

public record CandidateApplicationSummaryResponse(
        Long id,
        JobInfoResponse job,
        Long resumeId,
        String resumeFileName,
        ApplicationStatus status,
        Instant createdAt,
        Instant updatedAt) {}
