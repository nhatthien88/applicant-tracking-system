package com.tnt.hire_vn.application.dto.request;

import jakarta.validation.constraints.NotNull;

public record ApplyJobRequest(@NotNull(message = "Resume ID is required") Long resumeId) {}
