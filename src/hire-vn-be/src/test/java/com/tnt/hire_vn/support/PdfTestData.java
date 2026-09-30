package com.tnt.hire_vn.support;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Arrays;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;

/** Creates small, real PDF fixtures without requiring test resources on disk. */
public final class PdfTestData {
    private PdfTestData() {}

    public static byte[] emptyPdf() {
        try (PDDocument document = new PDDocument();
                ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            document.addPage(new PDPage());
            document.save(output);
            return output.toByteArray();
        } catch (IOException exception) {
            throw new IllegalStateException("Cannot create PDF test fixture", exception);
        }
    }

    public static byte[] textPdf(String text) {
        try (PDDocument document = new PDDocument();
                ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            document.addPage(new PDPage());
            try (PDPageContentStream content =
                    new PDPageContentStream(document, document.getPage(0))) {
                content.beginText();
                content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 12);
                content.newLineAtOffset(72, 720);
                content.showText(text);
                content.endText();
            }
            document.save(output);
            return output.toByteArray();
        } catch (IOException exception) {
            throw new IllegalStateException("Cannot create PDF test fixture", exception);
        }
    }

    public static byte[] paddedEmptyPdf(int size) {
        byte[] pdf = emptyPdf();
        if (pdf.length > size) {
            throw new IllegalArgumentException("Requested PDF size is smaller than its container");
        }
        return Arrays.copyOf(pdf, size);
    }
}
