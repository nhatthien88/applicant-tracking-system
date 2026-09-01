package com.tnt.hire_vn.application.dto.response;

import com.tnt.hire_vn.resume.enums.ParsingStatus;

public record ResumeInfoResponse(
        Long id,
        String fileName,
        ParsingStatus parsingStatus,
        ParsedResumeInfoResponse parsedResume) {}
