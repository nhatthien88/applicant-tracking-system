package com.tnt.hire_vn.resume.service;

import com.tnt.hire_vn.common.exception.BadRequestException;
import java.io.IOException;
import java.io.InputStream;
import lombok.RequiredArgsConstructor;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class ResumeTextExtractionService {
    private final ResumeTextSanitizer resumeTextSanitizer;

    /**
     * Extracts raw text from a PDF content stream.
     *
     * @param pdfContent open PDF content stream; caller remains responsible for closing it
     * @return extracted raw text
     * @throws ResumeTextExtractionException when the PDF has no usable text after normalization
     * @throws BadRequestException when the PDF cannot be read
     */
    public String extractText(InputStream pdfContent) {
        // BR-02: Uploaded resumes must be extracted before matching can use structured data.
        try (PDDocument document = Loader.loadPDF(pdfContent.readAllBytes())) {
            // PDFBox can emit a NUL for glyphs without a Unicode mapping, such as icon fonts.
            String rawText =
                    resumeTextSanitizer.sanitize(new PDFTextStripper().getText(document)).trim();

            if (rawText.isBlank()) {
                throw new ResumeTextExtractionException(
                        "Resume PDF does not contain readable text");
            }

            return rawText;
        } catch (IOException exception) {
            throw new BadRequestException("Cannot extract text from resume PDF");
        }
    }

    /**
     * Extracts raw text from an uploaded PDF multipart file.
     *
     * @param file uploaded PDF resume file
     * @return extracted raw text
     * @throws ResumeTextExtractionException when the PDF has no usable text after normalization
     * @throws BadRequestException when the PDF cannot be read
     */
    public String extractText(MultipartFile file) {
        try (InputStream pdfContent = file.getInputStream()) {
            return extractText(pdfContent);
        } catch (IOException exception) {
            throw new BadRequestException("Cannot extract text from resume PDF");
        }
    }
}
