package com.tnt.hire_vn.common.ai.resume;

import java.util.List;

public record ResumeExtractionResult(
        ExtractedField fullName,
        ExtractedField email,
        ExtractedField phoneNumber,
        ExtractedField summary,
        List<ExtractedField> skills,
        List<Experience> experiences,
        List<Education> educations) {
    public record ExtractedField(String value, Double confidence, String sourceText) {}

    public record Experience(
            ExtractedField company,
            ExtractedField position,
            ExtractedField startDate,
            ExtractedField endDate,
            ExtractedField description) {}

    public record Education(
            ExtractedField school,
            ExtractedField degree,
            ExtractedField major,
            ExtractedField startDate,
            ExtractedField endDate) {}
}
