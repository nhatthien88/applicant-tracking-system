package com.tnt.hire_vn.resume.config;

import jakarta.validation.constraints.Min;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties(prefix = "resume-parsing.budget")
public record ResumeParsingBudgetProperties(
        @Min(1) int maxJobsPerMinute, @Min(1) int maxJobsPerDay) {}
