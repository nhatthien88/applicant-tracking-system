package com.tnt.hire_vn.matching.service;

import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.matching.enums.MatchCategory;
import com.tnt.hire_vn.matching.repository.MatchingDataRepository.MatchingConfig;
import com.tnt.hire_vn.resume.entity.ParsedResume;
import com.tnt.hire_vn.resume.service.SkillListNormalizer;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

@Component
public class MatchScoreCalculator {

    private static final BigDecimal ONE_HUNDRED = BigDecimal.valueOf(100);
    private static final Pattern YEARS_PATTERN =
            Pattern.compile(
                    "(\\d+(?:[.,]\\d+)?)\\s*\\+?\\s*(?:years?|năm)", Pattern.CASE_INSENSITIVE);
    private static final List<String> COMMON_SKILLS =
            List.of(
                    "java",
                    "spring boot",
                    "spring",
                    "sql",
                    "postgresql",
                    "mysql",
                    "react",
                    "angular",
                    "vue",
                    "python",
                    "javascript",
                    "typescript",
                    "node.js",
                    "docker",
                    "kubernetes",
                    "aws",
                    "git",
                    "rest",
                    "hibernate",
                    "jpa",
                    "c#",
                    ".net",
                    "php",
                    "laravel");

    private final MatchingContentBuilder contentBuilder;
    private final SkillListNormalizer skillListNormalizer;

    public MatchScoreCalculator(
            MatchingContentBuilder contentBuilder, SkillListNormalizer skillListNormalizer) {
        this.contentBuilder = contentBuilder;
        this.skillListNormalizer = skillListNormalizer;
    }

    public MatchScores calculate(
            Job job, ParsedResume parsedResume, double semanticSimilarity, MatchingConfig config) {
        BigDecimal semanticScore = toPercentage(semanticSimilarity);
        Set<String> requiredSkills = findSkills(job.getRequirements());
        Set<String> resumeSkills = normalizeSkills(parsedResume);
        List<String> matchedSkills =
                requiredSkills.stream().filter(resumeSkills::contains).sorted().toList();
        List<String> missingSkills =
                requiredSkills.stream()
                        .filter(skill -> !resumeSkills.contains(skill))
                        .sorted()
                        .toList();
        BigDecimal skillsScore =
                requiredSkills.isEmpty()
                        ? semanticScore
                        : score(matchedSkills.size(), requiredSkills.size());
        ComponentScore experience = calculateExperienceScore(job, parsedResume, semanticScore);
        ComponentScore education = calculateEducationScore(job, parsedResume, semanticScore);
        BigDecimal overallScore =
                weightedScore(skillsScore, experience.score(), education.score(), config);
        Map<String, Object> explanation = new HashMap<>();
        explanation.put("semanticSimilarityScore", semanticScore);
        explanation.put("scoringVersion", "v1");
        explanation.put("skillsFallbackToSemantic", requiredSkills.isEmpty());
        explanation.put("experienceFallbackToSemantic", experience.usesSemanticFallback());
        explanation.put("educationFallbackToSemantic", education.usesSemanticFallback());
        explanation.put("requiredExperienceYears", experience.requiredValue());
        explanation.put("candidateExperienceYears", experience.candidateValue());
        explanation.put("requiredEducationLevel", education.requiredValue());
        explanation.put("candidateEducationLevel", education.candidateValue());
        explanation.put("reviewedResumeRequired", true);
        explanation.put("automaticDecisionMade", false);
        return new MatchScores(
                overallScore,
                skillsScore,
                experience.score(),
                education.score(),
                categoryFor(overallScore, config),
                matchedSkills,
                missingSkills,
                explanation);
    }

    private Set<String> findSkills(String text) {
        if (text == null || text.isBlank()) {
            return Set.of();
        }
        String normalizedText = contentBuilder.normalize(text);
        return COMMON_SKILLS.stream()
                .filter(skill -> normalizedText.contains(contentBuilder.normalize(skill)))
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private Set<String> normalizeSkills(ParsedResume parsedResume) {
        return skillListNormalizer.readNormalizedSkillNames(parsedResume.getSkills());
    }

    private ComponentScore calculateExperienceScore(
            Job job, ParsedResume parsedResume, BigDecimal semanticScore) {
        BigDecimal requiredYears = extractMaximumYears(job.getRequirements());
        if (requiredYears == null) {
            return ComponentScore.semanticFallback(semanticScore);
        }
        BigDecimal candidateYears =
                extractMaximumYears(
                        String.join(
                                "\n", contentBuilder.collectText(parsedResume.getExperiences())));
        BigDecimal score =
                candidateYears == null
                        ? BigDecimal.ZERO
                        : candidateYears
                                .multiply(ONE_HUNDRED)
                                .divide(requiredYears, 2, RoundingMode.HALF_UP)
                                .min(ONE_HUNDRED);
        return new ComponentScore(score, false, requiredYears, candidateYears);
    }

    private ComponentScore calculateEducationScore(
            Job job, ParsedResume parsedResume, BigDecimal semanticScore) {
        int requiredLevel = educationLevel(job.getRequirements());
        if (requiredLevel < 0) {
            return ComponentScore.semanticFallback(semanticScore);
        }
        int candidateLevel =
                educationLevel(
                        String.join(
                                "\n", contentBuilder.collectText(parsedResume.getEducations())));
        BigDecimal score =
                candidateLevel < 0
                        ? BigDecimal.ZERO
                        : BigDecimal.valueOf(candidateLevel)
                                .multiply(ONE_HUNDRED)
                                .divide(BigDecimal.valueOf(requiredLevel), 2, RoundingMode.HALF_UP)
                                .min(ONE_HUNDRED);
        return new ComponentScore(
                score,
                false,
                BigDecimal.valueOf(requiredLevel),
                candidateLevel < 0 ? null : BigDecimal.valueOf(candidateLevel));
    }

    private BigDecimal extractMaximumYears(String value) {
        if (value == null) {
            return null;
        }
        Matcher matcher = YEARS_PATTERN.matcher(value);
        BigDecimal maximum = null;
        while (matcher.find()) {
            BigDecimal years = new BigDecimal(matcher.group(1).replace(',', '.'));
            maximum = maximum == null || years.compareTo(maximum) > 0 ? years : maximum;
        }
        return maximum;
    }

    private int educationLevel(String value) {
        if (value == null || value.isBlank()) {
            return -1;
        }
        String normalized = contentBuilder.normalize(value);
        if (containsAny(normalized, "phd", "doctor", "tiến sĩ")) {
            return 4;
        }
        if (containsAny(normalized, "master", "thạc sĩ")) {
            return 3;
        }
        if (containsAny(normalized, "bachelor", "university", "đại học", "cử nhân")) {
            return 2;
        }
        if (containsAny(normalized, "associate", "college", "cao đẳng")) {
            return 1;
        }
        if (containsAny(normalized, "high school", "trung học phổ thông")) {
            return 1;
        }
        return -1;
    }

    private boolean containsAny(String value, String... candidates) {
        return java.util.Arrays.stream(candidates).anyMatch(value::contains);
    }

    private BigDecimal weightedScore(
            BigDecimal skillsScore,
            BigDecimal experienceScore,
            BigDecimal educationScore,
            MatchingConfig config) {
        return skillsScore
                .multiply(config.skillsWeight())
                .add(experienceScore.multiply(config.experienceWeight()))
                .add(educationScore.multiply(config.educationWeight()))
                .divide(ONE_HUNDRED, 2, RoundingMode.HALF_UP);
    }

    private MatchCategory categoryFor(BigDecimal overallScore, MatchingConfig config) {
        if (overallScore.compareTo(config.strongThreshold()) >= 0) {
            return MatchCategory.STRONG_MATCH;
        }
        if (overallScore.compareTo(config.potentialThreshold()) >= 0) {
            return MatchCategory.POTENTIAL_MATCH;
        }
        return MatchCategory.LOW_MATCH;
    }

    private BigDecimal toPercentage(double similarity) {
        double clamped = Math.max(0, Math.min(1, similarity));
        return BigDecimal.valueOf(clamped * 100).setScale(2, RoundingMode.HALF_UP);
    }

    private BigDecimal score(int numerator, int denominator) {
        return BigDecimal.valueOf(numerator)
                .multiply(ONE_HUNDRED)
                .divide(BigDecimal.valueOf(denominator), 2, RoundingMode.HALF_UP);
    }

    public record MatchScores(
            BigDecimal overallScore,
            BigDecimal skillsScore,
            BigDecimal experienceScore,
            BigDecimal educationScore,
            MatchCategory category,
            List<String> matchedSkills,
            List<String> missingSkills,
            Map<String, Object> explanation) {}

    private record ComponentScore(
            BigDecimal score,
            boolean usesSemanticFallback,
            BigDecimal requiredValue,
            BigDecimal candidateValue) {
        private static ComponentScore semanticFallback(BigDecimal score) {
            return new ComponentScore(score, true, null, null);
        }
    }
}
