package com.tnt.hire_vn.resume.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.tnt.hire_vn.common.ai.resume.ResumeExtractionResult;
import com.tnt.hire_vn.common.exception.BadRequestException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

/** Converts grouped skill text into atomic skills for resume review and deterministic matching. */
@Component
public class SkillListNormalizer {
    private static final ObjectMapper JSON_MAPPER = new ObjectMapper();
    private static final Pattern SKILL_SEPARATOR = Pattern.compile("[,;\\r\\n•]+");

    /**
     * Splits each AI-extracted skill into atomic values while retaining the original confidence and
     * source text for BR-04 traceability.
     *
     * @param skills AI-extracted skill fields
     * @return atomic, de-duplicated skill fields
     */
    public List<ResumeExtractionResult.ExtractedField> normalizeExtractedSkills(
            List<ResumeExtractionResult.ExtractedField> skills) {
        Map<String, ResumeExtractionResult.ExtractedField> normalized = new LinkedHashMap<>();
        if (skills == null) {
            return List.of();
        }

        for (ResumeExtractionResult.ExtractedField skill : skills) {
            if (skill == null) {
                continue;
            }
            for (String value : split(skill.value())) {
                normalized.putIfAbsent(
                        canonical(value),
                        new ResumeExtractionResult.ExtractedField(
                                value, skill.confidence(), skill.sourceText()));
            }
        }
        return List.copyOf(normalized.values());
    }

    /**
     * Validates and normalizes the skills supplied by HR during review.
     *
     * @param skills review request skill array
     * @return JSON array containing atomic skill strings
     * @throws BadRequestException when skills is not an array of strings
     */
    public ArrayNode normalizeReviewedSkills(Object skills) {
        JsonNode input = JSON_MAPPER.valueToTree(skills);
        if (!input.isArray()) {
            throw new BadRequestException("Skills must be a JSON array");
        }

        Set<String> uniqueSkills = new LinkedHashSet<>();
        List<String> normalizedSkills = new ArrayList<>();
        for (JsonNode skill : input) {
            if (!skill.isTextual()) {
                throw new BadRequestException("Each skill must be a text value");
            }
            for (String value : split(skill.textValue())) {
                if (uniqueSkills.add(canonical(value))) {
                    normalizedSkills.add(value);
                }
            }
        }
        return JSON_MAPPER.valueToTree(normalizedSkills);
    }

    /**
     * Reads atomic skill names from persisted JSON, including legacy grouped string values.
     *
     * @param skills persisted review or extraction skill JSON
     * @return lower-case names ready for deterministic matching
     */
    public Set<String> readNormalizedSkillNames(JsonNode skills) {
        Set<String> normalized = new LinkedHashSet<>();
        if (skills == null || !skills.isArray()) {
            return normalized;
        }

        for (JsonNode skill : skills) {
            String value = skill.isTextual() ? skill.textValue() : skill.path("value").asText(null);
            for (String atomicSkill : split(value)) {
                normalized.add(canonical(atomicSkill));
            }
        }
        return normalized;
    }

    private List<String> split(String value) {
        if (value == null || value.isBlank()) {
            return List.of();
        }
        return SKILL_SEPARATOR
                .splitAsStream(value)
                .map(String::trim)
                .filter(part -> !part.isEmpty())
                .toList();
    }

    private String canonical(String value) {
        return value.toLowerCase(Locale.ROOT).replaceAll("\\s+", " ").trim();
    }
}
