package com.tnt.hire_vn.matching.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tnt.hire_vn.common.ai.embedding.config.GeminiEmbeddingProperties;
import com.tnt.hire_vn.common.exception.BadRequestException;
import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.resume.entity.ParsedResume;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

@Component
public class MatchingContentBuilder {

    private static final ObjectMapper JSON_MAPPER = new ObjectMapper();

    private final GeminiEmbeddingProperties embeddingProperties;

    public MatchingContentBuilder(GeminiEmbeddingProperties embeddingProperties) {
        this.embeddingProperties = embeddingProperties;
    }

    public String buildJobContent(Job job) {
        return joinContent(job.getTitle(), job.getDescription(), job.getRequirements());
    }

    public String buildResumeContent(ParsedResume parsedResume) {
        // BR-07: raw CV text and direct PII are excluded from the external embedding input.
        return joinContent(
                sanitizeForEmbedding(parsedResume.getSummary()),
                sanitizeForEmbedding(jsonToText(parsedResume.getSkills())),
                sanitizeForEmbedding(jsonToText(parsedResume.getExperiences())),
                sanitizeForEmbedding(jsonToText(parsedResume.getEducations())));
    }

    public String sha256(String input) {
        try {
            byte[] hash =
                    MessageDigest.getInstance("SHA-256")
                            .digest(input.getBytes(StandardCharsets.UTF_8));
            return java.util.HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is unavailable", exception);
        }
    }

    public String toJson(Object value) {
        try {
            return JSON_MAPPER.writeValueAsString(value);
        } catch (Exception exception) {
            throw new IllegalStateException("Unable to serialize matching result", exception);
        }
    }

    public List<String> readStringList(String value) {
        try {
            return JSON_MAPPER.readValue(value, new TypeReference<>() {});
        } catch (Exception exception) {
            throw new IllegalStateException("Unable to read matching skills", exception);
        }
    }

    public Map<String, Object> readMap(String value) {
        try {
            return JSON_MAPPER.readValue(value, new TypeReference<>() {});
        } catch (Exception exception) {
            throw new IllegalStateException("Unable to read matching explanation", exception);
        }
    }

    public List<String> collectText(JsonNode value) {
        List<String> values = new ArrayList<>();
        collectText(value, values);
        return values;
    }

    public String normalize(String value) {
        return value.trim().toLowerCase(Locale.ROOT).replaceAll("\\s+", " ");
    }

    private String joinContent(String... values) {
        String content =
                java.util.Arrays.stream(values)
                        .filter(Objects::nonNull)
                        .map(String::trim)
                        .filter(value -> !value.isEmpty())
                        .collect(Collectors.joining("\n"));
        if (content.isBlank()) {
            throw new BadRequestException("Matching requires job and reviewed resume content");
        }
        if (content.length() > embeddingProperties.maxInputChars()) {
            return content.substring(0, embeddingProperties.maxInputChars());
        }
        return content;
    }

    private String jsonToText(JsonNode value) {
        return String.join("\n", collectText(value));
    }

    private void collectText(JsonNode value, List<String> values) {
        if (value == null || value.isNull()) {
            return;
        }
        if (value.isValueNode()) {
            values.add(value.asText());
            return;
        }
        value.elements().forEachRemaining(child -> collectText(child, values));
    }

    private String sanitizeForEmbedding(String value) {
        if (value == null) {
            return null;
        }
        return value.replaceAll("(?i)[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,}", "[redacted-email]")
                .replaceAll("(?<!\\d)(?:\\+?84|0)\\d[\\d .-]{7,}\\d(?!\\d)", "[redacted-phone]");
    }
}
