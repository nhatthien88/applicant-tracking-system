package com.tnt.hire_vn.resume.mapper;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.tnt.hire_vn.common.ai.resume.ResumeExtractionResult;
import com.tnt.hire_vn.resume.entity.ParsedResume;
import com.tnt.hire_vn.resume.entity.Resume;
import com.tnt.hire_vn.resume.entity.ResumeParseJob;
import com.tnt.hire_vn.resume.enums.ResumeParseJobStatus;
import com.tnt.hire_vn.resume.service.ResumeTextSanitizer;
import com.tnt.hire_vn.resume.service.SkillListNormalizer;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

class ResumeExtractionResultMapperTest {

    private final ResumeExtractionResultMapper mapper =
            new ResumeExtractionResultMapper(new ResumeTextSanitizer(), new SkillListNormalizer());

    private ResumeParseJob createParseJob() {
        Resume resume =
                Resume.builder()
                        .filePath("resumes/candidate-cv.pdf")
                        .fileName("candidate-cv.pdf")
                        .fileType("PDF")
                        .fileSize(1024L)
                        .build();
        resume.setId(10L);

        ResumeParseJob parseJob =
                ResumeParseJob.builder()
                        .resume(resume)
                        .status(ResumeParseJobStatus.PROCESSING)
                        .aiProvider("GEMINI")
                        .aiModel("gemini-test-model")
                        .promptVersion("resume-extraction-v1")
                        .build();
        parseJob.setId(20L);

        return parseJob;
    }

    private ResumeExtractionResult.ExtractedField field(String value) {
        return new ResumeExtractionResult.ExtractedField(value, 0.95, value);
    }

    @Test
    void toParsedResume_withCompleteExtraction_shouldMapDataAndTraceMetadata() {
        // Arrange
        ResumeParseJob parseJob = createParseJob();
        Instant extractedAt = Instant.parse("2026-09-01T10:30:00Z");
        String rawText = "Nguyen Van A has Java experience.";

        ResumeExtractionResult extractionResult =
                new ResumeExtractionResult(
                        field("Nguyen Van A"),
                        field("candidate@example.com"),
                        field("0900000001"),
                        field("Java backend developer"),
                        List.of(field("Java")),
                        List.of(
                                new ResumeExtractionResult.Experience(
                                        field("TNT"),
                                        field("Backend Developer"),
                                        null,
                                        null,
                                        null)),
                        List.of(
                                new ResumeExtractionResult.Education(
                                        field("UIT"), field("Bachelor"), null, null, null)));

        // Act
        ParsedResume result =
                mapper.toParsedResume(parseJob, rawText, extractionResult, extractedAt);

        // Assert
        assertEquals(parseJob.getResume(), result.getResume());
        assertEquals(parseJob, result.getSourceParseJob());

        assertEquals("Nguyen Van A", result.getFullName());
        assertEquals("candidate@example.com", result.getEmail());
        assertEquals("0900000001", result.getPhoneNumber());
        assertEquals("Java backend developer", result.getSummary());

        assertEquals("Java", result.getSkills().get(0).get("value").asText());

        assertEquals("TNT", result.getExperiences().get(0).get("company").get("value").asText());

        assertEquals("UIT", result.getEducations().get(0).get("school").get("value").asText());

        assertEquals(rawText, result.getRawText());

        assertEquals("GEMINI", result.getExtractionProvider());
        assertEquals("gemini-test-model", result.getExtractionModel());
        assertEquals("resume-extraction-v1", result.getPromptVersion());
        assertEquals(extractedAt, result.getExtractedAt());

        assertTrue(result.getExtractionResult().has("fullName"));
    }

    @Test
    void toParsedResume_withMissingOptionalFieldsAndLists_shouldUseNullsAndEmptyArrays() {
        // Arrange
        ResumeParseJob parseJob = createParseJob();
        Instant extractedAt = Instant.parse("2026-09-01T10:30:00Z");

        ResumeExtractionResult extractionResult =
                new ResumeExtractionResult(null, null, null, null, null, null, null);

        // Act
        ParsedResume result =
                mapper.toParsedResume(parseJob, "raw text", extractionResult, extractedAt);

        // Assert
        assertNull(result.getFullName());
        assertNull(result.getEmail());
        assertNull(result.getPhoneNumber());
        assertNull(result.getSummary());

        assertTrue(result.getSkills().isArray());
        assertTrue(result.getSkills().isEmpty());

        assertTrue(result.getExperiences().isArray());
        assertTrue(result.getExperiences().isEmpty());

        assertTrue(result.getEducations().isArray());
        assertTrue(result.getEducations().isEmpty());

        assertEquals("raw text", result.getRawText());
        assertEquals("GEMINI", result.getExtractionProvider());
        assertEquals("gemini-test-model", result.getExtractionModel());
        assertEquals("resume-extraction-v1", result.getPromptVersion());
        assertEquals(extractedAt, result.getExtractedAt());
    }

    @Test
    void toParsedResume_withUnsafePdfAndAiText_shouldSanitizePersistedValues() {
        // Arrange
        ResumeParseJob parseJob = createParseJob();
        ResumeExtractionResult extractionResult =
                new ResumeExtractionResult(
                        field("Nguyen\u0000 Van A"),
                        null,
                        null,
                        field("Java\u0007 developer"),
                        List.of(field("Spring\u0000 Boot")),
                        List.of(),
                        List.of());

        // Act
        ParsedResume result =
                mapper.toParsedResume(
                        parseJob,
                        "CV\u0000 text",
                        extractionResult,
                        Instant.parse("2026-09-01T10:30:00Z"));

        // Assert
        assertEquals("Nguyen  Van A", result.getFullName());
        assertEquals("Java  developer", result.getSummary());
        assertEquals("Spring  Boot", result.getSkills().get(0).get("value").asText());
        assertEquals("CV  text", result.getRawText());
        assertEquals(
                "Nguyen  Van A",
                result.getExtractionResult().path("fullName").path("value").asText());
    }

    @Test
    void toParsedResume_withGroupedSkills_shouldPersistAtomicSkillsAndKeepSourceTrace() {
        // Arrange
        ResumeParseJob parseJob = createParseJob();
        ResumeExtractionResult.ExtractedField groupedSkill =
                new ResumeExtractionResult.ExtractedField(
                        "SQL, Excel, Python", 0.91, "Technical skills: SQL, Excel, Python");
        ResumeExtractionResult extractionResult =
                new ResumeExtractionResult(
                        null, null, null, null, List.of(groupedSkill), List.of(), List.of());

        // Act
        ParsedResume result =
                mapper.toParsedResume(
                        parseJob,
                        "raw text",
                        extractionResult,
                        Instant.parse("2026-09-01T10:30:00Z"));

        // Assert
        assertEquals(3, result.getSkills().size());
        assertEquals("SQL", result.getSkills().get(0).path("value").asText());
        assertEquals("Python", result.getSkills().get(2).path("value").asText());
        assertEquals(
                "Technical skills: SQL, Excel, Python",
                result.getSkills().get(2).path("sourceText").asText());
        assertEquals(
                "Excel", result.getExtractionResult().path("skills").get(1).path("value").asText());
    }
}
