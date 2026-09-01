package com.tnt.hire_vn.resume.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.tnt.hire_vn.common.ai.resume.ResumeExtractionClient;
import com.tnt.hire_vn.common.ai.resume.ResumeExtractionResult;
import com.tnt.hire_vn.common.exception.ResourceNotFoundException;
import com.tnt.hire_vn.resume.entity.Resume;
import com.tnt.hire_vn.resume.entity.ResumeParseJob;
import com.tnt.hire_vn.resume.enums.ResumeParseJobStatus;
import com.tnt.hire_vn.resume.repository.ResumeParseJobRepository;
import com.tnt.hire_vn.storage.StorageService;
import java.io.IOException;
import java.io.InputStream;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ResumeParsingServiceTest {

    @Mock private StorageService storageService;
    @Mock private ResumeTextExtractionService resumeTextExtractionService;
    @Mock private ResumeParseJobRepository resumeParseJobRepository;
    @Mock private ResumeExtractionClient resumeExtractionClient;
    @Mock private InputStream resumeContent;

    @InjectMocks private ResumeParsingService resumeParsingService;

    private Resume createResume() {
        return Resume.builder()
                .filePath("resumes/candidate-cv.pdf")
                .fileName("candidate-cv.pdf")
                .fileType("application/pdf")
                .fileSize(1024L)
                .build();
    }

    private ResumeParseJob createParseJob(
            Long parseJobId, Resume resume, ResumeParseJobStatus status) {
        ResumeParseJob parseJob = ResumeParseJob.builder().resume(resume).status(status).build();
        parseJob.setId(parseJobId);
        return parseJob;
    }

    @Test
    void extractRawTextForProcessingJob_withActiveResume_shouldDownloadExtractAndCloseStream()
            throws IOException {
        // Arrange
        Long parseJobId = 20L;
        String filePath = "resumes/candidate-cv.pdf";
        String rawText = "Candidate has Java and Spring Boot experience.";

        Resume resume =
                Resume.builder()
                        .filePath(filePath)
                        .fileName("candidate-cv.pdf")
                        .fileType("application/pdf")
                        .fileSize(1024L)
                        .build();

        ResumeParseJob processingJob =
                ResumeParseJob.builder()
                        .resume(resume)
                        .status(ResumeParseJobStatus.PROCESSING)
                        .build();
        processingJob.setId(parseJobId);

        when(resumeParseJobRepository.findByIdWithResume(parseJobId))
                .thenReturn(Optional.of(processingJob));
        when(storageService.download(filePath)).thenReturn(resumeContent);
        when(resumeTextExtractionService.extractText(resumeContent)).thenReturn(rawText);

        // Act
        String result = resumeParsingService.extractRawTextForProcessingJob(parseJobId);

        // Assert
        assertEquals(rawText, result);
        verify(storageService).download(filePath);
        verify(resumeTextExtractionService).extractText(resumeContent);
        verify(resumeContent).close();
    }

    @Test
    void extractRawTextForProcessingJob_withMissingJob_shouldThrowResourceNotFoundException() {
        // Arrange
        Long parseJobId = 20L;
        when(resumeParseJobRepository.findByIdWithResume(parseJobId)).thenReturn(Optional.empty());

        // Act
        ResourceNotFoundException exception =
                assertThrows(
                        ResourceNotFoundException.class,
                        () -> resumeParsingService.extractRawTextForProcessingJob(parseJobId));

        // Assert
        assertEquals("Resume parsing not found with id: 20", exception.getMessage());
        verifyNoInteractions(storageService, resumeTextExtractionService);
    }

    @Test
    void extractRawTextForProcessingJob_withNonProcessingJob_shouldThrowIllegalStateException() {
        // Arrange
        Long parseJobId = 20L;
        Resume resume = createResume();
        ResumeParseJob queuedJob = createParseJob(parseJobId, resume, ResumeParseJobStatus.QUEUED);

        when(resumeParseJobRepository.findByIdWithResume(parseJobId))
                .thenReturn(Optional.of(queuedJob));

        // Act
        IllegalStateException exception =
                assertThrows(
                        IllegalStateException.class,
                        () -> resumeParsingService.extractRawTextForProcessingJob(parseJobId));

        // Assert
        assertEquals("Resume parsing job is not processing", exception.getMessage());
        verifyNoInteractions(storageService, resumeTextExtractionService);
    }

    @Test
    void extractRawTextForProcessingJob_withDeletedResume_shouldThrowIllegalStateException() {
        // Arrange
        Long parseJobId = 20L;
        Resume resume = createResume();
        resume.setDeletedAt(Instant.parse("2026-09-01T10:00:00Z"));

        ResumeParseJob processingJob =
                createParseJob(parseJobId, resume, ResumeParseJobStatus.PROCESSING);

        when(resumeParseJobRepository.findByIdWithResume(parseJobId))
                .thenReturn(Optional.of(processingJob));

        // Act
        IllegalStateException exception =
                assertThrows(
                        IllegalStateException.class,
                        () -> resumeParsingService.extractRawTextForProcessingJob(parseJobId));

        // Assert
        assertEquals("Resume was deleted before parsing", exception.getMessage());
        verifyNoInteractions(storageService, resumeTextExtractionService);
    }

    @Test
    void extractRawText_whenClosingStorageStreamFails_shouldThrowIllegalStateException()
            throws IOException {
        // Arrange
        Resume resume = createResume();

        when(storageService.download(resume.getFilePath())).thenReturn(resumeContent);
        when(resumeTextExtractionService.extractText(resumeContent)).thenReturn("raw text");
        doThrow(new IOException("stream close failed")).when(resumeContent).close();

        // Act
        IllegalStateException exception =
                assertThrows(
                        IllegalStateException.class,
                        () -> resumeParsingService.extractRawText(resume));

        // Assert
        assertEquals("Cannot close resume content stream", exception.getMessage());
        assertEquals(IOException.class, exception.getCause().getClass());
    }

    @Test
    void extractStructuredData_shouldDelegateRawTextToAiClient() {
        // Arrange
        String rawText = "Candidate has Java and Spring Boot experience.";
        ResumeExtractionResult expectedResult =
                new ResumeExtractionResult(null, null, null, null, List.of(), List.of(), List.of());

        when(resumeExtractionClient.extract(rawText)).thenReturn(expectedResult);

        // Act
        ResumeExtractionResult result = resumeParsingService.extractStructuredData(rawText);

        // Assert
        assertSame(expectedResult, result);
        verify(resumeExtractionClient).extract(rawText);
    }
}
