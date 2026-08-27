package com.tnt.hire_vn.application.dto.response;

import com.tnt.hire_vn.application.enums.ApplicationStatus;
import java.time.Instant;

public record ApplicationSummaryResponse(
        Long id,
        Long candidateId,
        String candidateFullName,
        String candidateEmail,
        Long resumeId,
        String resumeFileName,
        ApplicationStatus status,
        Instant createdAt) {}
