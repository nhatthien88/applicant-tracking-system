package com.tnt.hire_vn.matching.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.tnt.hire_vn.common.ai.embedding.config.GeminiEmbeddingProperties;
import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.matching.repository.MatchingDataRepository.MatchingConfig;
import com.tnt.hire_vn.resume.entity.ParsedResume;
import com.tnt.hire_vn.resume.entity.Resume;
import com.tnt.hire_vn.resume.service.SkillListNormalizer;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.Test;

class MatchScoreCalculatorTest {

    private static final Clock CLOCK =
            Clock.fixed(Instant.parse("2026-04-15T10:00:00Z"), ZoneOffset.UTC);

    @Test
    void calculate_withExplicitExperienceAndEducationRequirements_shouldScoreSeparateFields() {
        MatchScoreCalculator calculator = newCalculator();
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
                                        .add(experience("2019-01", "2023-01")))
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
    void calculate_withTenYearsFromStructuredDates_shouldUseExperienceScoreWithoutTextFallback() {
        Job job =
                Job.builder()
                        .title("Backend Engineer")
                        .requirements("At least 3 years of Java experience")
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
                                        .add(experience("2015-01", "2025-01")))
                        .educations(JsonNodeFactory.instance.arrayNode())
                        .rawText("10 years backend experience")
                        .build();

        MatchScoreCalculator.MatchScores scores =
                newCalculator().calculate(job, parsedResume, 0.20, defaultConfig());

        assertEquals(0, new BigDecimal("100.00").compareTo(scores.experienceScore()));
        assertEquals(new BigDecimal("3"), scores.explanation().get("requiredExperienceYears"));
        assertEquals(new BigDecimal("10.00"), scores.explanation().get("candidateExperienceYears"));
        assertEquals(false, scores.explanation().get("experienceFallbackToSemantic"));
    }

    @Test
    void calculate_withLegacyGroupedSkills_shouldMatchEachAtomicRequiredSkill() {
        // Arrange
        MatchScoreCalculator calculator = newCalculator();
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

    @Test
    void calculate_shouldMatchSkillsOnlyAtTermBoundaries() {
        assertScores(
                calculateSkills("JavaScript", List.of("JavaScript")),
                List.of("javascript"),
                List.of());
        assertScores(calculateSkills("Java", List.of("Java")), List.of("java"), List.of());
        assertScores(
                calculateSkills("PostgreSQL", List.of("PostgreSQL")),
                List.of("postgresql"),
                List.of());
        assertScores(calculateSkills("MySQL", List.of("MySQL")), List.of("mysql"), List.of());
    }

    @Test
    void calculate_shouldMatchDistinctSkillsInSeparateOccurrences() {
        assertScores(
                calculateSkills("Java and JavaScript", List.of("Java", "JavaScript")),
                List.of("java", "javascript"),
                List.of());
    }

    @Test
    void calculate_shouldPreferTheMostSpecificOverlappingSkill() {
        assertScores(
                calculateSkills("Spring Boot", List.of("Spring Boot")),
                List.of("spring boot"),
                List.of());
        assertScores(
                calculateSkills("Spring and Spring Boot", List.of("Spring", "Spring Boot")),
                List.of("spring", "spring boot"),
                List.of());
    }

    @Test
    void calculate_shouldRecognizeSkillsWithPunctuation() {
        assertScores(
                calculateSkills("C#, .NET, and Node.js", List.of("C#", ".NET", "Node.js")),
                List.of(".net", "c#", "node.js"),
                List.of());
    }

    @Test
    void calculate_withoutRecognizedSkill_shouldFallbackToSemanticScore() {
        MatchScoreCalculator.MatchScores scores =
                calculateSkills("We are interested in legitimate candidates", List.of("Java"));

        assertEquals(BigDecimal.valueOf(20).setScale(2), scores.skillsScore());
        assertEquals(List.of(), scores.matchedSkills());
        assertEquals(List.of(), scores.missingSkills());
        assertEquals(true, scores.explanation().get("skillsFallbackToSemantic"));
    }

    private void assertScores(
            MatchScoreCalculator.MatchScores scores,
            List<String> expectedMatchedSkills,
            List<String> expectedMissingSkills) {
        assertEquals(0, BigDecimal.valueOf(100).compareTo(scores.skillsScore()));
        assertEquals(expectedMatchedSkills, scores.matchedSkills());
        assertEquals(expectedMissingSkills, scores.missingSkills());
    }

    private MatchScoreCalculator.MatchScores calculateSkills(
            String requirements, List<String> resumeSkills) {
        Job job = Job.builder().title("Engineer").requirements(requirements).build();
        ArrayNode skills = JsonNodeFactory.instance.arrayNode();
        resumeSkills.forEach(skills::add);
        ParsedResume parsedResume =
                ParsedResume.builder()
                        .resume(
                                Resume.builder()
                                        .filePath("resumes/demo.pdf")
                                        .fileName("demo.pdf")
                                        .fileType("PDF")
                                        .fileSize(10L)
                                        .build())
                        .skills(skills)
                        .experiences(JsonNodeFactory.instance.arrayNode())
                        .educations(JsonNodeFactory.instance.arrayNode())
                        .rawText("demo")
                        .build();
        return newCalculator().calculate(job, parsedResume, 0.20, defaultConfig());
    }

    private MatchScoreCalculator newCalculator() {
        MatchingContentBuilder contentBuilder =
                new MatchingContentBuilder(
                        new GeminiEmbeddingProperties("gemini-embedding-001", 768, 6000, 20));
        return new MatchScoreCalculator(
                contentBuilder,
                new SkillListNormalizer(),
                new SkillMatcher(contentBuilder),
                new ExperienceDurationCalculator(CLOCK));
    }

    private static com.fasterxml.jackson.databind.node.ObjectNode experience(
            String startDate, String endDate) {
        return JsonNodeFactory.instance
                .objectNode()
                .put("startDate", startDate)
                .put("endDate", endDate);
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
