package com.tnt.hire_vn.matching.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.tnt.hire_vn.common.ai.embedding.config.GeminiEmbeddingProperties;
import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.matching.repository.MatchingDataRepository.MatchingConfig;
import com.tnt.hire_vn.resume.entity.ParsedResume;
import com.tnt.hire_vn.resume.entity.Resume;
import com.tnt.hire_vn.resume.service.SkillListNormalizer;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;

class MatchScoreCalculatorTest {

    @Test
    void calculate_withExplicitExperienceAndEducationRequirements_shouldScoreSeparateFields() {
        MatchingContentBuilder contentBuilder =
                new MatchingContentBuilder(
                        new GeminiEmbeddingProperties("gemini-embedding-001", 768, 6000, 20));
        MatchScoreCalculator calculator =
                new MatchScoreCalculator(contentBuilder, new SkillListNormalizer());
        Job job =
                Job.builder()
                        .title("Backend Engineer")
                        .requirements("Bachelor degree and at least 3 years of Java experience")
                        .build();
        ParsedResume parsedResume =
                ParsedResume.builder()
                        .resume(
                                Resume.builder()
                                        .filePath("resumes/demo.pdf")
                                        .fileName("demo.pdf")
                                        .fileType("PDF")
                                        .fileSize(10L)
                                        .build())
                        .skills(JsonNodeFactory.instance.arrayNode().add("Java"))
                        .experiences(
                                JsonNodeFactory.instance
                                        .arrayNode()
                                        .add("4 years backend experience"))
                        .educations(
                                JsonNodeFactory.instance
                                        .arrayNode()
                                        .add("Master of Computer Science"))
                        .rawText("demo")
                        .build();

        MatchScoreCalculator.MatchScores scores =
                calculator.calculate(job, parsedResume, 0.20, defaultConfig());

        assertEquals(BigDecimal.valueOf(100), scores.experienceScore());
        assertEquals(BigDecimal.valueOf(100), scores.educationScore());
        assertEquals(false, scores.explanation().get("experienceFallbackToSemantic"));
        assertEquals(false, scores.explanation().get("educationFallbackToSemantic"));
    }

    @Test
    void calculate_withLegacyGroupedSkills_shouldMatchEachAtomicRequiredSkill() {
        // Arrange
        MatchingContentBuilder contentBuilder =
                new MatchingContentBuilder(
                        new GeminiEmbeddingProperties("gemini-embedding-001", 768, 6000, 20));
        MatchScoreCalculator calculator =
                new MatchScoreCalculator(contentBuilder, new SkillListNormalizer());
        Job job =
                Job.builder()
                        .title("Data Analyst")
                        .requirements("Required: SQL and Python")
                        .build();
        ParsedResume parsedResume =
                ParsedResume.builder()
                        .resume(
                                Resume.builder()
                                        .filePath("resumes/demo.pdf")
                                        .fileName("demo.pdf")
                                        .fileType("PDF")
                                        .fileSize(10L)
                                        .build())
                        .skills(JsonNodeFactory.instance.arrayNode().add("SQL, Excel, Python"))
                        .experiences(JsonNodeFactory.instance.arrayNode())
                        .educations(JsonNodeFactory.instance.arrayNode())
                        .rawText("demo")
                        .build();

        // Act
        MatchScoreCalculator.MatchScores scores =
                calculator.calculate(job, parsedResume, 0.20, defaultConfig());

        // Assert
        assertEquals(0, BigDecimal.valueOf(100).compareTo(scores.skillsScore()));
        assertEquals(List.of("python", "sql"), scores.matchedSkills());
        assertEquals(List.of(), scores.missingSkills());
    }

    private MatchingConfig defaultConfig() {
        return new MatchingConfig(
                0L,
                BigDecimal.valueOf(50),
                BigDecimal.valueOf(35),
                BigDecimal.valueOf(15),
                BigDecimal.valueOf(70),
                BigDecimal.valueOf(50));
    }
}
