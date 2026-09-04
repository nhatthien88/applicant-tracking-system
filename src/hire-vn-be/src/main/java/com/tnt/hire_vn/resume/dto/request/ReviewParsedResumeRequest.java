package com.tnt.hire_vn.resume.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ReviewParsedResumeRequest(
        @NotNull Long version,
        @Size(max = 255) String fullName,
        @Email @Size(max = 255) String email,
        @Size(max = 50) String phoneNumber,
        @Size(max = 4000) String summary,
        @NotNull Object skills,
        @NotNull Object experiences,
        @NotNull Object educations) {}
