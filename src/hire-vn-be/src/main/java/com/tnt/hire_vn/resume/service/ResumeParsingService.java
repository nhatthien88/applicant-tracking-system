package com.tnt.hire_vn.resume.service;

import com.tnt.hire_vn.common.exception.BadRequestException;
import com.tnt.hire_vn.common.exception.ConflictException;
import com.tnt.hire_vn.resume.entity.ParsedResume;
import com.tnt.hire_vn.resume.entity.Resume;
import com.tnt.hire_vn.resume.enums.ParsingStatus;
import com.tnt.hire_vn.resume.repository.ParsedResumeRepository;
import com.tnt.hire_vn.resume.repository.ResumeRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
@Slf4j
public class ResumeParsingService {
    private final ResumeRepository resumeRepository;
    private final ParsedResumeRepository parsedResumeRepository;
    private final ResumeTextExtractionService resumeTextExtractionService;

    /**
     * Parses an uploaded resume and stores raw extracted text for HR review.
     *
     * @param resume uploaded resume metadata
     * @param file uploaded PDF resume file
     * @throws ConflictException when the resume already has parsed data
     */
    @Transactional
    public void parseUploadedResume(Resume resume, MultipartFile file) {
        // BR-02: A resume must be extracted into structured data before matching and ranking.
        if (parsedResumeRepository.existsByResume_Id(resume.getId())) {
            throw new ConflictException("Resume has already been parsed");
        }

        resume.setParsingStatus(ParsingStatus.PROCESSING);
        resume.setParsingError(null);

        try {
            String rawText = resumeTextExtractionService.extractText(file);
            ParsedResume parsedResume =
                    ParsedResume.builder().resume(resume).rawText(rawText).build();

            parsedResumeRepository.save(parsedResume);
            resume.setParsingStatus(ParsingStatus.SUCCESS);
        } catch (BadRequestException exception) {
            resume.setParsingStatus(ParsingStatus.FAILED);
            resume.setParsingError(exception.getMessage());
            log.warn(
                    "Resume parsing failed: resumeId={}, reason={}",
                    resume.getId(),
                    exception.getMessage());
        }
        resumeRepository.save(resume);
    }
}
