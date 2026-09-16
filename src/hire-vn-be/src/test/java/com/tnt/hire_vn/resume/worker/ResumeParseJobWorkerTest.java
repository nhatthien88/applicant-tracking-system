package com.tnt.hire_vn.resume.worker;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.tnt.hire_vn.common.ai.resume.ResumeExtractionException;
import com.tnt.hire_vn.common.ai.resume.ResumeExtractionResult;
import com.tnt.hire_vn.common.exception.BadRequestException;
import com.tnt.hire_vn.resume.enums.ResumeParseJobErrorCode;
import com.tnt.hire_vn.resume.service.ResumeParseJobService;
import com.tnt.hire_vn.resume.service.ResumeParsingService;
import com.tnt.hire_vn.resume.service.ResumeTextExtractionException;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ResumeParseJobWorkerTest {

    @Mock private ResumeParseJobService resumeParseJobService;
    @Mock private ResumeParsingService resumeParsingService;

    @InjectMocks private ResumeParseJobWorker resumeParseJobWorker;

    @Test
    void processNextQueuedJob_withClaimedJob_shouldExtractAndPersistSuccessfully() {
        // Arrange
        Long parseJobId = 20L;
        String rawText = "Candidate has Java and Spring Boot experience.";
        ResumeExtractionResult extractionResult =
                new ResumeExtractionResult(null, null, null, null, List.of(), List.of(), List.of());

        when(resumeParseJobService.claimNextQueuedJob()).thenReturn(Optional.of(parseJobId));
        when(resumeParsingService.extractRawTextForProcessingJob(parseJobId)).thenReturn(rawText);
        when(resumeParsingService.extractStructuredData(rawText)).thenReturn(extractionResult);
        when(resumeParseJobService.completeSuccessfully(parseJobId, rawText, extractionResult))
                .thenReturn(true);

        // Act
        resumeParseJobWorker.processNextQueuedJob();

        // Assert
        InOrder inOrder = inOrder(resumeParseJobService, resumeParsingService);
        inOrder.verify(resumeParseJobService).claimNextQueuedJob();
        inOrder.verify(resumeParsingService).extractRawTextForProcessingJob(parseJobId);
        inOrder.verify(resumeParsingService).extractStructuredData(rawText);
        inOrder.verify(resumeParseJobService)
                .completeSuccessfully(parseJobId, rawText, extractionResult);

        verify(resumeParseJobService, never())
                .completeFailed(eq(parseJobId), any(ResumeParseJobErrorCode.class));
    }

    @Test
    void processNextQueuedJob_whenNoJobExists_shouldDoNothing() {
        // Arrange
        when(resumeParseJobService.claimNextQueuedJob()).thenReturn(Optional.empty());

        // Act
        resumeParseJobWorker.processNextQueuedJob();

        // Assert
        verify(resumeParseJobService).claimNextQueuedJob();
        verifyNoInteractions(resumeParsingService);
        verify(resumeParseJobService, never()).completeSuccessfully(any(), any(), any());
        verify(resumeParseJobService, never()).completeFailed(any(), any());
    }

    @Test
    void processNextQueuedJob_whenAiExtractionFails_shouldRecordAiExtractionFailure() {
        // Arrange
        Long parseJobId = 20L;
        String rawText = "Candidate has Java experience.";

        when(resumeParseJobService.claimNextQueuedJob()).thenReturn(Optional.of(parseJobId));
        when(resumeParsingService.extractRawTextForProcessingJob(parseJobId)).thenReturn(rawText);
        when(resumeParsingService.extractStructuredData(rawText))
                .thenThrow(new ResumeExtractionException("AI response is invalid"));

        // Act
        resumeParseJobWorker.processNextQueuedJob();

        // Assert
        verify(resumeParseJobService)
                .completeFailed(parseJobId, ResumeParseJobErrorCode.AI_MALFORMED_RESPONSE);
        verify(resumeParseJobService, never()).completeSuccessfully(any(), any(), any());
    }

    @Test
    void processNextQueuedJob_whenPdfExtractionFails_shouldRecordPdfExtractionFailure() {
        // Arrange
        Long parseJobId = 20L;

        when(resumeParseJobService.claimNextQueuedJob()).thenReturn(Optional.of(parseJobId));
        when(resumeParsingService.extractRawTextForProcessingJob(parseJobId))
                .thenThrow(new BadRequestException("Cannot extract text from resume PDF"));

        // Act
        resumeParseJobWorker.processNextQueuedJob();

        // Assert
        verify(resumeParseJobService)
                .completeFailed(parseJobId, ResumeParseJobErrorCode.PDF_TEXT_EXTRACTION_FAILED);
        verify(resumeParsingService).extractRawTextForProcessingJob(parseJobId);
        verify(resumeParsingService, never()).extractStructuredData(any());
        verify(resumeParseJobService, never()).completeSuccessfully(any(), any(), any());
    }

    @Test
    void processNextQueuedJob_whenExtractedTextIsEmpty_shouldRecordInvalidTextFailure() {
        // Arrange
        Long parseJobId = 20L;

        when(resumeParseJobService.claimNextQueuedJob()).thenReturn(Optional.of(parseJobId));
        when(resumeParsingService.extractRawTextForProcessingJob(parseJobId))
                .thenThrow(new ResumeTextExtractionException("Resume PDF has no usable text"));

        // Act
        resumeParseJobWorker.processNextQueuedJob();

        // Assert
        verify(resumeParseJobService)
                .completeFailed(parseJobId, ResumeParseJobErrorCode.INVALID_EXTRACTED_TEXT);
        verify(resumeParsingService, never()).extractStructuredData(any());
        verify(resumeParseJobService, never()).completeSuccessfully(any(), any(), any());
    }

    @Test
    void processNextQueuedJob_whenUnexpectedRuntimeErrorOccurs_shouldRecordUnexpectedFailure() {
        // Arrange
        Long parseJobId = 20L;

        when(resumeParseJobService.claimNextQueuedJob()).thenReturn(Optional.of(parseJobId));
        when(resumeParsingService.extractRawTextForProcessingJob(parseJobId))
                .thenThrow(new IllegalStateException("Storage is unavailable"));

        // Act
        resumeParseJobWorker.processNextQueuedJob();

        // Assert
        verify(resumeParseJobService)
                .completeFailed(parseJobId, ResumeParseJobErrorCode.UNEXPECTED_PROCESSING_ERROR);
        verify(resumeParseJobService, never()).completeSuccessfully(any(), any(), any());
    }

    @Test
    void processNextQueuedJob_whenFailureCannotBeRecorded_shouldNotPropagateException() {
        // Arrange
        Long parseJobId = 20L;

        when(resumeParseJobService.claimNextQueuedJob()).thenReturn(Optional.of(parseJobId));
        when(resumeParsingService.extractRawTextForProcessingJob(parseJobId))
                .thenThrow(new BadRequestException("Cannot extract text from resume PDF"));
        when(resumeParseJobService.completeFailed(
                        parseJobId, ResumeParseJobErrorCode.PDF_TEXT_EXTRACTION_FAILED))
                .thenThrow(new IllegalStateException("Database is unavailable"));

        // Act and Assert
        assertDoesNotThrow(() -> resumeParseJobWorker.processNextQueuedJob());

        verify(resumeParseJobService)
                .completeFailed(parseJobId, ResumeParseJobErrorCode.PDF_TEXT_EXTRACTION_FAILED);
    }
}
