package com.tnt.hire_vn.common.ai.gemini.config;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties(prefix = "ai.gemini")
public record GeminiProperties(
        @NotBlank String apiKey,
        @NotBlank String model,
        @NotBlank String baseUrl,
        @Min(1) int maxInputChars,
        @Min(1) int maxOutputTokens,
        @Min(1) int connectTimeoutMs,
        @Min(1) int readTimeoutMs) {}
