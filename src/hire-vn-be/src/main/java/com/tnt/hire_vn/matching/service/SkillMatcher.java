package com.tnt.hire_vn.matching.service;

import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

/** Finds canonical skills in job requirements without matching skill-name substrings. */
@Component
public class SkillMatcher {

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

    public SkillMatcher(MatchingContentBuilder contentBuilder) {
        this.contentBuilder = contentBuilder;
    }

    /**
     * Finds skills that appear as complete terms in a job requirement. When skills overlap, the
     * more specific (longer) skill wins for that occurrence.
     *
     * @param text job requirements
     * @return canonical, de-duplicated skill names in their first matched order
     */
    public Set<String> findSkills(String text) {
        if (text == null || text.isBlank()) {
            return Set.of();
        }

        String normalizedText = contentBuilder.normalize(text);
        List<SkillMatch> candidates =
                COMMON_SKILLS.stream()
                        .map(contentBuilder::normalize)
                        .flatMap(skill -> findMatches(normalizedText, skill).stream())
                        .sorted(
                                Comparator.comparingInt(SkillMatch::length)
                                        .reversed()
                                        .thenComparingInt(SkillMatch::start))
                        .toList();

        List<SkillMatch> accepted = new java.util.ArrayList<>();
        for (SkillMatch candidate : candidates) {
            if (accepted.stream().noneMatch(match -> match.overlaps(candidate))) {
                accepted.add(candidate);
            }
        }

        return accepted.stream()
                .sorted(Comparator.comparingInt(SkillMatch::start))
                .map(SkillMatch::skill)
                .collect(java.util.stream.Collectors.toCollection(LinkedHashSet::new));
    }

    private List<SkillMatch> findMatches(String text, String skill) {
        Pattern pattern =
                Pattern.compile(
                        "(?<![\\p{L}\\p{N}])" + Pattern.quote(skill) + "(?![\\p{L}\\p{N}])");
        Matcher matcher = pattern.matcher(text);
        List<SkillMatch> matches = new java.util.ArrayList<>();
        while (matcher.find()) {
            matches.add(new SkillMatch(skill, matcher.start(), matcher.end()));
        }
        return matches;
    }

    private record SkillMatch(String skill, int start, int end) {
        private int length() {
            return end - start;
        }

        private boolean overlaps(SkillMatch other) {
            return start < other.end && other.start < end;
        }
    }
}
