package com.tnt.hire_vn.resume.config;

import jakarta.validation.constraints.Min;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties(prefix = "resume-parsing.retry")
public record ResumeParsingRetryProperties(@Min(1) int maxAttempts) {}
