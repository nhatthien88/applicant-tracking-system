package com.tnt.hire_vn.resume.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tnt.hire_vn.application.entity.Application;
import com.tnt.hire_vn.application.repository.ApplicationRepository;
import com.tnt.hire_vn.common.audit.service.AuditLogService;
import com.tnt.hire_vn.common.exception.BadRequestException;
import com.tnt.hire_vn.common.exception.ConflictException;
import com.tnt.hire_vn.common.exception.ResourceNotFoundException;
import com.tnt.hire_vn.matching.dto.response.MatchingRecalculationJobResponse;
import com.tnt.hire_vn.matching.service.MatchingRecalculationJobService;
import com.tnt.hire_vn.resume.dto.request.ReviewParsedResumeRequest;
import com.tnt.hire_vn.resume.dto.response.ResumeReviewResponse;
import com.tnt.hire_vn.resume.entity.ParsedResume;
import com.tnt.hire_vn.resume.enums.ReviewStatus;
import com.tnt.hire_vn.resume.repository.ParsedResumeRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ResumeReviewService {

    private static final ObjectMapper JSON_MAPPER = new ObjectMapper();

    private final ApplicationRepository applicationRepository;
    private final ParsedResumeRepository parsedResumeRepository;
    private final AuditLogService auditLogService;
    private final MatchingRecalculationJobService matchingRecalculationJobService;
    private final SkillListNormalizer skillListNormalizer;
    private final Clock clock;

    /**
     * Returns the parsed resume and immutable extraction source trace for an HR owner to review.
     *
     * @param hrId authenticated HR user identifier
     * @param jobId job identifier in the HR route
     * @param applicationId application identifier in the HR route
     * @return parsed resume data, its version, and original AI extraction result
     * @throws ResourceNotFoundException when the HR does not own the application or no parsed
     *     resume exists
     */
    @Transactional
    public ResumeReviewResponse getResumeForReview(Long hrId, Long jobId, Long applicationId) {
        Application application = getOwnedApplication(hrId, jobId, applicationId);
        ParsedResume parsedResume = getParsedResume(application, applicationId);

        // BR-07: access to the source trace can contain candidate PII and must be auditable.
        auditLogService.recordParsedResumeView(
                application.getJob().getHr(), parsedResume.getId(), applicationId);

        return toResponse(parsedResume);
    }

    /**
     * Applies an HR-reviewed version of parsed resume fields while retaining the original AI
     * extraction trace.
     *
     * @param hrId authenticated HR user identifier
     * @param jobId job identifier in the HR route
     * @param applicationId application identifier in the HR route
     * @param request reviewed values and the version displayed to the HR user
     * @return the saved reviewed resume with its incremented version
     * @throws BadRequestException when list fields are not JSON arrays
     * @throws ConflictException when another review changed the parsed resume first
     * @throws ResourceNotFoundException when the HR does not own the application or no parsed
     *     resume exists
     */
    @Transactional
    public ResumeReviewResponse reviewParsedResume(
            Long hrId, Long jobId, Long applicationId, ReviewParsedResumeRequest request) {
        validateReviewRequest(request);

        Application application = getOwnedApplication(hrId, jobId, applicationId);
        ParsedResume parsedResume = getParsedResume(application, applicationId);

        if (!request.version().equals(parsedResume.getVersion())) {
            throw new ConflictException(
                    "Parsed resume has been updated. Reload it before saving changes.");
        }

        Long previousVersion = parsedResume.getVersion();
        JsonNode reviewedSkills = skillListNormalizer.normalizeReviewedSkills(request.skills());
        JsonNode reviewedExperiences = toJson(request.experiences());
        JsonNode reviewedEducations = toJson(request.educations());
        List<String> updatedFields =
                getUpdatedFields(
                        parsedResume,
                        request,
                        reviewedSkills,
                        reviewedExperiences,
                        reviewedEducations);
        Instant reviewedAt = Instant.now(clock);

        // BR-03: HR review is required before downstream matching or a decision; no automatic
        // rejection occurs.
        parsedResume.setFullName(normalizeNullable(request.fullName()));
        parsedResume.setEmail(normalizeNullable(request.email()));
        parsedResume.setPhoneNumber(normalizeNullable(request.phoneNumber()));
        parsedResume.setSummary(normalizeNullable(request.summary()));
        parsedResume.setSkills(reviewedSkills);
        parsedResume.setExperiences(reviewedExperiences);
        parsedResume.setEducations(reviewedEducations);
        parsedResume.setReviewStatus(ReviewStatus.REVIEWED);
        parsedResume.setReviewedBy(application.getJob().getHr());
        parsedResume.setReviewedAt(reviewedAt);

        ParsedResume savedParsedResume = parsedResumeRepository.saveAndFlush(parsedResume);

        // BR-03: approved data must become available for asynchronous matching without a second HR
        // action. The recalculation service coalesces simultaneous reviews for this job.
        MatchingRecalculationJobResponse recalculationJob =
                matchingRecalculationJobService.enqueueAfterResumeReview(hrId, jobId);

        // BR-04: extractionResult is intentionally never overwritten, so the source trace remains
        // immutable.
        auditLogService.recordParsedResumeReview(
                application.getJob().getHr(),
                savedParsedResume.getId(),
                previousVersion,
                savedParsedResume.getVersion(),
                reviewedAt,
                updatedFields);

        return toResponse(savedParsedResume, recalculationJob);
    }

    private Application getOwnedApplication(Long hrId, Long jobId, Long applicationId) {
        return applicationRepository
                .findByIdAndJob_IdAndJob_Hr_Id(applicationId, jobId, hrId)
                .orElseThrow(() -> new ResourceNotFoundException("Application", applicationId));
    }

    private ParsedResume getParsedResume(Application application, Long applicationId) {
        return parsedResumeRepository
                .findByResume_Id(application.getResume().getId())
                .orElseThrow(
                        () ->
                                new ResourceNotFoundException(
                                        "Parsed resume for application", applicationId));
    }

    private void validateReviewRequest(ReviewParsedResumeRequest request) {
        if (request.version() == null || request.version() < 0) {
            throw new BadRequestException("Version must be zero or a positive number");
        }

        if (!(request.skills() instanceof List<?>)
                || !(request.experiences() instanceof List<?>)
                || !(request.educations() instanceof List<?>)) {
            throw new BadRequestException(
                    "Skills, experiences, and educations must be JSON arrays");
        }
    }

    private List<String> getUpdatedFields(
            ParsedResume parsedResume,
            ReviewParsedResumeRequest request,
            JsonNode reviewedSkills,
            JsonNode reviewedExperiences,
            JsonNode reviewedEducations) {
        List<String> updatedFields = new ArrayList<>();

        addIfChanged(
                updatedFields,
                "fullName",
                parsedResume.getFullName(),
                normalizeNullable(request.fullName()));
        addIfChanged(
                updatedFields,
                "email",
                parsedResume.getEmail(),
                normalizeNullable(request.email()));
        addIfChanged(
                updatedFields,
                "phoneNumber",
                parsedResume.getPhoneNumber(),
                normalizeNullable(request.phoneNumber()));
        addIfChanged(
                updatedFields,
                "summary",
                parsedResume.getSummary(),
                normalizeNullable(request.summary()));
        addIfChanged(updatedFields, "skills", parsedResume.getSkills(), reviewedSkills);
        addIfChanged(
                updatedFields, "experiences", parsedResume.getExperiences(), reviewedExperiences);
        addIfChanged(updatedFields, "educations", parsedResume.getEducations(), reviewedEducations);

        return updatedFields;
    }

    private void addIfChanged(
            List<String> updatedFields,
            String fieldName,
            Object currentValue,
            Object reviewedValue) {
        if (!Objects.equals(currentValue, reviewedValue)) {
            updatedFields.add(fieldName);
        }
    }

    private String normalizeNullable(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private JsonNode toJson(Object value) {
        return JSON_MAPPER.valueToTree(value);
    }

    private Object toApiValue(JsonNode value) {
        return value == null ? null : JSON_MAPPER.convertValue(value, Object.class);
    }

    private ResumeReviewResponse toResponse(ParsedResume parsedResume) {
        return toResponse(parsedResume, null);
    }

    private ResumeReviewResponse toResponse(
            ParsedResume parsedResume, MatchingRecalculationJobResponse recalculationJob) {
        return new ResumeReviewResponse(
                parsedResume.getId(),
                parsedResume.getVersion(),
                parsedResume.getFullName(),
                parsedResume.getEmail(),
                parsedResume.getPhoneNumber(),
                parsedResume.getSummary(),
                toApiValue(parsedResume.getSkills()),
                toApiValue(parsedResume.getExperiences()),
                toApiValue(parsedResume.getEducations()),
                toApiValue(parsedResume.getExtractionResult()),
                parsedResume.getReviewStatus(),
                parsedResume.getReviewedAt(),
                recalculationJob);
    }
}
