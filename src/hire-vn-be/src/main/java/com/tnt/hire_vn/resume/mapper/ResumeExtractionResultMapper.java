package com.tnt.hire_vn.resume.mapper;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tnt.hire_vn.common.ai.resume.ResumeExtractionResult;
import com.tnt.hire_vn.resume.entity.ParsedResume;
import com.tnt.hire_vn.resume.entity.ResumeParseJob;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import org.springframework.stereotype.Component;

@Component
public class ResumeExtractionResultMapper {
    private static final ObjectMapper JSON_MAPPER = new ObjectMapper();

    /**
     * Maps one AI extraction result to a parsed resume ready for persistence.
     *
     * @param parseJob processing job that produced the result
     * @param rawText raw text extracted from the stored PDF
     * @param extractionResult validated structured result returned by the AI adapter
     * @param extractedAt time at which structured extraction completed
     * @return parsed resume with extraction trace metadata
     */
    public ParsedResume toParsedResume(
            ResumeParseJob parseJob,
            String rawText,
            ResumeExtractionResult extractionResult,
            Instant extractedAt) {
        Objects.requireNonNull(parseJob, "parseJob must not be null");
        Objects.requireNonNull(parseJob.getResume(), "parseJob.resume must not be null");
        Objects.requireNonNull(rawText, "rawText must not be null");
        Objects.requireNonNull(extractionResult, "extractionResult must not be null");
        Objects.requireNonNull(extractedAt, "extractedAt must not be null");

        // BR-02: Persist structured data and its AI trace from the same parsing job.
        return ParsedResume.builder()
                .resume(parseJob.getResume())
                .sourceParseJob(parseJob)
                .fullName(valueOf(extractionResult.fullName()))
                .email(valueOf(extractionResult.email()))
                .phoneNumber(valueOf(extractionResult.phoneNumber()))
                .summary(valueOf(extractionResult.summary()))
                .skills(toJson(extractionResult.skills()))
                .experiences(toJson(extractionResult.experiences()))
                .educations(toJson(extractionResult.educations()))
                .rawText(rawText)
                .extractionResult(JSON_MAPPER.valueToTree(extractionResult))
                .extractionProvider(parseJob.getAiProvider())
                .extractionModel(parseJob.getAiModel())
                .promptVersion(parseJob.getPromptVersion())
                .extractedAt(extractedAt)
                .build();
    }

    private String valueOf(ResumeExtractionResult.ExtractedField field) {
        return field == null ? null : field.value();
    }

    private JsonNode toJson(List<?> values) {
        return JSON_MAPPER.valueToTree(values == null ? List.of() : values);
    }
}
