package com.tnt.hire_vn.resume.worker;

import com.tnt.hire_vn.common.ai.resume.ResumeExtractionException;
import com.tnt.hire_vn.common.ai.resume.ResumeExtractionResult;
import com.tnt.hire_vn.common.exception.BadRequestException;
import com.tnt.hire_vn.resume.enums.ResumeParseJobErrorCode;
import com.tnt.hire_vn.resume.service.ResumeParseJobService;
import com.tnt.hire_vn.resume.service.ResumeParsingService;
import com.tnt.hire_vn.resume.service.ResumeTextExtractionException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(
        name = "resume-parsing.worker.enabled",
        havingValue = "true",
        matchIfMissing = true)
@RequiredArgsConstructor
@Slf4j
public class ResumeParseJobWorker {
    private final ResumeParseJobService resumeParseJobService;
    private final ResumeParsingService resumeParsingService;

    @Scheduled(fixedDelayString = "${resume-parsing.worker.fixed-delay-ms:5000}")
    public void processNextQueuedJob() {
        resumeParseJobService.claimNextQueuedJob().ifPresent(this::processJob);
    }

    private void processJob(Long parseJobId) {
        try {
            String rawText = resumeParsingService.extractRawTextForProcessingJob(parseJobId);
            ResumeExtractionResult extractionResult =
                    resumeParsingService.extractStructuredData(rawText);

            boolean persisted =
                    resumeParseJobService.completeSuccessfully(
                            parseJobId, rawText, extractionResult);

            log.info("Resume parsing job completed: jobId={}, persisted={}", parseJobId, persisted);
        } catch (ResumeExtractionException exception) {
            completeFailure(parseJobId, toErrorCode(exception), exception);
        } catch (ResumeTextExtractionException exception) {
            completeFailure(parseJobId, ResumeParseJobErrorCode.INVALID_EXTRACTED_TEXT, exception);
        } catch (BadRequestException exception) {
            completeFailure(
                    parseJobId, ResumeParseJobErrorCode.PDF_TEXT_EXTRACTION_FAILED, exception);
        } catch (RuntimeException exception) {
            completeFailure(
                    parseJobId, ResumeParseJobErrorCode.UNEXPECTED_PROCESSING_ERROR, exception);
        }
    }

    private ResumeParseJobErrorCode toErrorCode(ResumeExtractionException exception) {
        return switch (exception.getFailureType()) {
            case TIMEOUT -> ResumeParseJobErrorCode.AI_TIMEOUT;
            case RATE_LIMITED -> ResumeParseJobErrorCode.AI_RATE_LIMITED;
            case INVALID_INPUT -> ResumeParseJobErrorCode.INVALID_EXTRACTED_TEXT;
            case INPUT_TOO_LARGE -> ResumeParseJobErrorCode.EXTRACTED_TEXT_TOO_LARGE;
            case MALFORMED_RESPONSE -> ResumeParseJobErrorCode.AI_MALFORMED_RESPONSE;
            case PROVIDER_FAILURE -> ResumeParseJobErrorCode.AI_EXTRACTION_FAILED;
        };
    }

    private void completeFailure(
            Long parseJobId, ResumeParseJobErrorCode errorCode, RuntimeException exception) {
        try {
            boolean recorded = resumeParseJobService.completeFailed(parseJobId, errorCode);

            log.warn(
                    "Resume parsing job failed: jobId={}, errorCode={}, recorded={}, exceptionType={}, reason={}",
                    parseJobId,
                    errorCode,
                    recorded,
                    exception.getClass().getSimpleName(),
                    exception.getMessage());
        } catch (RuntimeException completionException) {
            log.error(
                    "Unable to record resume parsing failure: jobId={}, errorCode={}, exceptionType={}",
                    parseJobId,
                    errorCode,
                    completionException.getClass().getSimpleName());
        }
    }
}
