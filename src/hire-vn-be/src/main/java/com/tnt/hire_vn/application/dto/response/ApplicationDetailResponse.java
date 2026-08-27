package com.tnt.hire_vn.application.dto.response;

import com.tnt.hire_vn.application.enums.ApplicationStatus;
import java.time.Instant;

public record ApplicationDetailResponse(
        Long id,
        JobInfoResponse job,
        CandidateInfoResponse candidate,
        ResumeInfoResponse resume,
        ApplicationStatus status,
        Instant reviewedAt,
        Instant createdAt,
        Instant updatedAt) {}
