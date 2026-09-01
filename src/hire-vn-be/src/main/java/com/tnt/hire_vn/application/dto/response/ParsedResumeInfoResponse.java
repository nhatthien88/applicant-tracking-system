package com.tnt.hire_vn.application.dto.response;

import com.fasterxml.jackson.databind.JsonNode;
import com.tnt.hire_vn.resume.enums.ReviewStatus;

public record ParsedResumeInfoResponse(
        String fullName,
        String email,
        String phoneNumber,
        String summary,
        JsonNode skills,
        JsonNode experiences,
        JsonNode educations,
        ReviewStatus reviewStatus) {}
