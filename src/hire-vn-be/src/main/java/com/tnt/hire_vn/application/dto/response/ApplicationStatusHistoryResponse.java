package com.tnt.hire_vn.application.dto.response;

import com.tnt.hire_vn.application.enums.ApplicationStatus;
import java.time.Instant;

public record ApplicationStatusHistoryResponse(
        Long id,
        ApplicationStatus fromStatus,
        ApplicationStatus toStatus,
        Long changedByUserId,
        Instant changedAt) {}
