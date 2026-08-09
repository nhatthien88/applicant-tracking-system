package com.tnt.hire_vn.resume.dto;

import com.tnt.hire_vn.resume.enums.ParsingStatus;

import java.time.Instant;

public record ResumeResponse(
        Long id,
        Long candidateId,
        String filePath,
        String fileName,
        String fileType,
        Long fileSize,
        ParsingStatus parsingStatus,
        Instant createdAt,
        Instant updatedAt
) {
}
