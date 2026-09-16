package com.tnt.hire_vn.resume.dto.response;

import com.tnt.hire_vn.matching.dto.response.MatchingRecalculationJobResponse;
import com.tnt.hire_vn.resume.enums.ReviewStatus;
import java.time.Instant;

public record ResumeReviewResponse(
        Long id,
        Long version,
        String fullName,
        String email,
        String phoneNumber,
        String summary,
        Object skills,
        Object experiences,
        Object educations,
        Object extractionResult,
        ReviewStatus reviewStatus,
        Instant reviewedAt,
        MatchingRecalculationJobResponse matchingRecalculationJob) {}
