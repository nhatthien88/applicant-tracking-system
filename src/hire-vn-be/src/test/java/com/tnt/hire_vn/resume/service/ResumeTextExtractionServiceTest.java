package com.tnt.hire_vn.resume.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.tnt.hire_vn.common.exception.BadRequestException;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.junit.jupiter.api.Test;

class ResumeTextExtractionServiceTest {

    private final ResumeTextExtractionService resumeTextExtractionService =
            new ResumeTextExtractionService(new ResumeTextSanitizer());

    private byte[] createPdf(String text) throws IOException {
        try (PDDocument document = new PDDocument()) {
            PDPage page = new PDPage();
            document.addPage(page);

            try (PDPageContentStream contentStream = new PDPageContentStream(document, page)) {
                contentStream.beginText();
                contentStream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 12);
                contentStream.newLineAtOffset(72, 720);
                contentStream.showText(text);
                contentStream.endText();
            }

            ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
            document.save(outputStream);
            return outputStream.toByteArray();
        }
    }

    private byte[] createBlankPdf() throws IOException {
        try (PDDocument document = new PDDocument()) {
            document.addPage(new PDPage());

            ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
            document.save(outputStream);
            return outputStream.toByteArray();
        }
    }

    @Test
    void extractText_withReadablePdf_shouldReturnTrimmedText() throws IOException {
        // Arrange
        byte[] pdfContent = createPdf("Java and Spring Boot");
        ByteArrayInputStream inputStream = new ByteArrayInputStream(pdfContent);

        // Act
        String result = resumeTextExtractionService.extractText(inputStream);

        // Assert
        assertEquals("Java and Spring Boot", result);
    }

    @Test
    void extractText_withBlankPdf_shouldThrowResumeTextExtractionException() throws IOException {
        // Arrange
        ByteArrayInputStream inputStream = new ByteArrayInputStream(createBlankPdf());

        // Act
        ResumeTextExtractionException exception =
                assertThrows(
                        ResumeTextExtractionException.class,
                        () -> resumeTextExtractionService.extractText(inputStream));

        // Assert
        assertEquals("Resume PDF does not contain readable text", exception.getMessage());
    }

    @Test
    void extractText_withUnreadableContent_shouldThrowBadRequestException() {
        // Arrange
        ByteArrayInputStream inputStream =
                new ByteArrayInputStream("not a PDF".getBytes(StandardCharsets.UTF_8));

        // Act
        BadRequestException exception =
                assertThrows(
                        BadRequestException.class,
                        () -> resumeTextExtractionService.extractText(inputStream));

        // Assert
        assertEquals("Cannot extract text from resume PDF", exception.getMessage());
    }
}
