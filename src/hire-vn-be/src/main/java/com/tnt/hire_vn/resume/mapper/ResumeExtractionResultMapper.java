package com.tnt.hire_vn.resume.mapper;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tnt.hire_vn.common.ai.resume.ResumeExtractionResult;
import com.tnt.hire_vn.resume.entity.ParsedResume;
import com.tnt.hire_vn.resume.entity.ResumeParseJob;
import com.tnt.hire_vn.resume.service.ResumeTextSanitizer;
import com.tnt.hire_vn.resume.service.SkillListNormalizer;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import org.springframework.stereotype.Component;

@Component
public class ResumeExtractionResultMapper {
    private static final ObjectMapper JSON_MAPPER = new ObjectMapper();

    private final ResumeTextSanitizer resumeTextSanitizer;
    private final SkillListNormalizer skillListNormalizer;

    public ResumeExtractionResultMapper(
            ResumeTextSanitizer resumeTextSanitizer, SkillListNormalizer skillListNormalizer) {
        this.resumeTextSanitizer = resumeTextSanitizer;
        this.skillListNormalizer = skillListNormalizer;
    }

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

        ResumeExtractionResult normalizedExtractionResult =
                new ResumeExtractionResult(
                        extractionResult.fullName(),
                        extractionResult.email(),
                        extractionResult.phoneNumber(),
                        extractionResult.summary(),
                        skillListNormalizer.normalizeExtractedSkills(extractionResult.skills()),
                        extractionResult.experiences(),
                        extractionResult.educations());

        // BR-02 and BR-04: Persist atomic skills with the source trace from the same parsing job.
        return ParsedResume.builder()
                .resume(parseJob.getResume())
                .sourceParseJob(parseJob)
                .fullName(valueOf(normalizedExtractionResult.fullName()))
                .email(valueOf(normalizedExtractionResult.email()))
                .phoneNumber(valueOf(normalizedExtractionResult.phoneNumber()))
                .summary(valueOf(normalizedExtractionResult.summary()))
                .skills(toJson(normalizedExtractionResult.skills()))
                .experiences(toJson(normalizedExtractionResult.experiences()))
                .educations(toJson(normalizedExtractionResult.educations()))
                .rawText(resumeTextSanitizer.sanitize(rawText))
                .extractionResult(
                        resumeTextSanitizer.sanitizeJson(
                                JSON_MAPPER.valueToTree(normalizedExtractionResult)))
                .extractionProvider(parseJob.getAiProvider())
                .extractionModel(parseJob.getAiModel())
                .promptVersion(parseJob.getPromptVersion())
                .extractedAt(extractedAt)
                .build();
    }

    private String valueOf(ResumeExtractionResult.ExtractedField field) {
        return field == null ? null : resumeTextSanitizer.sanitize(field.value());
    }

    private JsonNode toJson(List<?> values) {
        return resumeTextSanitizer.sanitizeJson(
                JSON_MAPPER.valueToTree(values == null ? List.of() : values));
    }
}
