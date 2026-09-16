package com.tnt.hire_vn.resume.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

class ResumeTextSanitizerTest {

    private final ResumeTextSanitizer resumeTextSanitizer = new ResumeTextSanitizer();

    @Test
    void sanitize_withPdfControlCharacters_shouldKeepVietnameseAndRemoveNul() {
        // Arrange
        String input = "Hồ sơ\u0000GitHub\r\nJava\u0007\tSpring";

        // Act
        String result = resumeTextSanitizer.sanitize(input);

        // Assert
        assertEquals("Hồ sơ GitHub\nJava \tSpring", result);
        assertFalse(result.contains("\u0000"));
    }

    @Test
    void sanitizeJson_withUnsafeKeysAndValues_shouldPreserveJsonShape() throws Exception {
        // Arrange
        ObjectMapper objectMapper = new ObjectMapper();
        var input = objectMapper.readTree("{\"skill\\u0000name\": [\"Ja\\u0000va\", 3]}");

        // Act
        var result = resumeTextSanitizer.sanitizeJson(input);

        // Assert
        assertEquals("Ja va", result.path("skill name").get(0).asText());
        assertEquals(3, result.path("skill name").get(1).asInt());
    }
}
