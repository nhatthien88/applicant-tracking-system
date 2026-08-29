package com.tnt.hire_vn.common.ai.resume;

public interface ResumeExtractionClient {
    /**
     * Extracts structured candidate information from raw resume text.
     *
     * @param rawText text extracted from an uploaded resume
     * @return structured extraction result with confidence and source trace
     */
    ResumeExtractionResult extract(String rawText);
}
