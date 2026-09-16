package com.tnt.hire_vn.matching.dto.response;

import com.tnt.hire_vn.matching.enums.MatchCategory;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public record MatchResultResponse(
        int rank,
        Long applicationId,
        Long candidateId,
        String candidateFullName,
        BigDecimal overallScore,
        BigDecimal skillsScore,
        BigDecimal experienceScore,
        BigDecimal educationScore,
        MatchCategory matchCategory,
        List<String> matchedSkills,
        List<String> missingSkills,
        Map<String, Object> explanation,
        Instant calculatedAt) {}
