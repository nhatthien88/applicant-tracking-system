package com.tnt.hire_vn.resume.service;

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
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ResumeParsingService {
    private final StorageService storageService;
    private final ResumeTextExtractionService resumeTextExtractionService;
    private final ResumeParseJobRepository resumeParseJobRepository;
    private final ResumeExtractionClient resumeExtractionClient;

    /**
     * Downloads a stored resume and extracts its raw PDF text.
     *
     * @param resume persisted resume whose PDF is stored in object storage
     * @return non-blank raw text extracted from the PDF
     * @throws IllegalStateException when the storage stream cannot be closed
     */
    public String extractRawText(Resume resume) {
        // BR-02: Resume content is extracted before AI creates structured data.
        try (InputStream resumeContent = storageService.download(resume.getFilePath())) {
            return resumeTextExtractionService.extractText(resumeContent);
        } catch (IOException exception) {
            throw new IllegalStateException("Cannot close resume content stream", exception);
        }
    }

    /**
     * Extracts raw text only for a resume parsing job claimed by a worker.
     *
     * @param parseJobId ID of the claimed parsing job
     * @return raw text extracted from the stored resume PDF
     * @throws ResourceNotFoundException when the parsing job does not exist
     * @throws IllegalStateException when the job is no longer processing or its resume was deleted
     */
    public String extractRawTextForProcessingJob(Long parseJobId) {
        ResumeParseJob parseJob =
                resumeParseJobRepository
                        .findByIdWithResume(parseJobId)
                        .orElseThrow(
                                () -> new ResourceNotFoundException("Resume parsing", parseJobId));

        if (parseJob.getStatus() != ResumeParseJobStatus.PROCESSING) {
            throw new IllegalStateException("Resume parsing job is not processing");
        }

        Resume resume = parseJob.getResume();
        if (resume.getDeletedAt() != null) {
            throw new IllegalStateException("Resume was deleted before parsing");
        }

        return extractRawText(resume);
    }

    /**
     * Extracts structured candidate data from already extracted resume text.
     *
     * @param rawText non-blank text extracted from a stored resume PDF
     * @return structured data extracted by the configured AI provider
     */
    public ResumeExtractionResult extractStructuredData(String rawText) {
        // BR-02: AI receives only text extracted from the stored resume.
        return resumeExtractionClient.extract(rawText);
    }
}
