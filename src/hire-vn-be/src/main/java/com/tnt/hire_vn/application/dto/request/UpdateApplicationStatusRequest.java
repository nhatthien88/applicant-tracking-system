package com.tnt.hire_vn.application.dto.request;

import com.tnt.hire_vn.application.enums.ApplicationStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateApplicationStatusRequest(@NotNull ApplicationStatus status) {}
