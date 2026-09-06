package com.tnt.hire_vn.common.ai.embedding.config;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties(prefix = "ai.gemini.embedding")
public record GeminiEmbeddingProperties(
        @NotBlank String model,
        @Min(768) @Max(768) int dimensions,
        @Min(1) int maxInputChars,
        @Min(1) int maxCandidatesPerRun) {}
