package com.tnt.hire_vn.application.service;

import com.tnt.hire_vn.application.dto.request.ApplyJobRequest;
import com.tnt.hire_vn.application.dto.response.*;
import com.tnt.hire_vn.application.entity.Application;
import com.tnt.hire_vn.application.repository.ApplicationRepository;
import com.tnt.hire_vn.common.audit.service.AuditLogService;
import com.tnt.hire_vn.common.exception.BadRequestException;
import com.tnt.hire_vn.common.exception.ConflictException;
import com.tnt.hire_vn.common.exception.ForbiddenActionException;
import com.tnt.hire_vn.common.exception.ResourceNotFoundException;
import com.tnt.hire_vn.common.persistence.UniqueConstraintViolationDetector;
import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.job.enums.JobStatus;
import com.tnt.hire_vn.job.repository.JobRepository;
import com.tnt.hire_vn.resume.dto.response.ResumeFileDownload;
import com.tnt.hire_vn.resume.entity.Resume;
import com.tnt.hire_vn.resume.repository.ParsedResumeRepository;
import com.tnt.hire_vn.resume.repository.ResumeRepository;
import com.tnt.hire_vn.storage.StorageService;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.entity.UserProfile;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserProfileRepository;
import com.tnt.hire_vn.user.repository.UserRepository;
import java.io.InputStream;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ApplicationService {
    private static final Set<String> APPLICATION_JOB_CANDIDATE_CONSTRAINTS =
            Set.of("uc_applications_job_candidate");

    private final ApplicationRepository applicationRepository;
    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final JobRepository jobRepository;
    private final ResumeRepository resumeRepository;
    private final ParsedResumeRepository parsedResumeRepository;
    private final StorageService storageService;
    private final AuditLogService auditLogService;

    /**
     * Creates a pending application for a candidate and an open job.
     *
     * @param candidateId authenticated candidate id
     * @param jobId open job id
     * @param request selected resume id
     * @return created application detail
     * @throws ResourceNotFoundException when the candidate, open job, or owned resume is not found
     * @throws ForbiddenActionException when the candidate account is inactive
     * @throws ConflictException when the candidate already applied to the job
     */
    @Transactional
    public ApplicationDetailResponse applyJob(
            Long candidateId, Long jobId, ApplyJobRequest request) {
        Job job =
                jobRepository
                        .findById(jobId)
                        .orElseThrow(() -> new ResourceNotFoundException("Job", jobId));

        if (job.getJobStatus() != JobStatus.OPEN) {
            throw new BadRequestException("Job is not open for applications");
        }

        Resume resume =
                resumeRepository
                        .findByIdAndCandidate_IdAndDeletedAtIsNull(request.resumeId(), candidateId)
                        .orElseThrow(
                                () -> new ResourceNotFoundException("Resume", request.resumeId()));

        if (applicationRepository.existsByJob_IdAndCandidate_Id(jobId, candidateId)) {
            throw new ConflictException("Candidate has already applied to this job");
        }

        User candidate =
                userRepository
                        .findById(candidateId)
                        .orElseThrow(() -> new ResourceNotFoundException("Candidate", candidateId));

        if (candidate.getRole() != UserRole.CANDIDATE || !candidate.isActive()) {
            throw new ForbiddenActionException("Inactive candidate cannot apply to jobs");
        }

        // BR-01: An application associates the candidate with the selected job and resume.
        Application application =
                Application.builder().candidate(candidate).job(job).resume(resume).build();

        Application saveApplication = saveApplicationOrThrowDuplicate(application);

        return toApplicationDetailResponse(saveApplication);
    }

    private ApplicationDetailResponse toApplicationDetailResponse(Application application) {
        User candidate = application.getCandidate();
        UserProfile profile =
                userProfileRepository
                        .findByUser_Id(candidate.getId())
                        .orElseThrow(
                                () -> new ResourceNotFoundException("Profile", candidate.getId()));
        Resume resume = application.getResume();

        return new ApplicationDetailResponse(
                application.getId(),
                new JobInfoResponse(application.getJob().getId(), application.getJob().getTitle()),
                new CandidateInfoResponse(
                        candidate.getId(),
                        profile.getFullName(),
                        candidate.getEmail(),
                        profile.getPhoneNumber(),
                        profile.getLocation()),
                new ResumeInfoResponse(
                        resume.getId(),
                        resume.getFileName(),
                        resume.getParsingStatus(),
                        parsedResumeRepository
                                .findByResume_Id(resume.getId())
                                .map(
                                        parsedResume ->
                                                new ParsedResumeInfoResponse(
                                                        parsedResume.getFullName(),
                                                        parsedResume.getEmail(),
                                                        parsedResume.getPhoneNumber(),
                                                        parsedResume.getSummary(),
                                                        parsedResume.getSkills(),
                                                        parsedResume.getExperiences(),
                                                        parsedResume.getEducations(),
                                                        parsedResume.getReviewStatus()))
                                .orElse(null)),
                application.getStatus(),
                application.getReviewedAt(),
                application.getCreatedAt(),
                application.getUpdatedAt());
    }

    private Application saveApplicationOrThrowDuplicate(Application application) {
        try {
            return applicationRepository.saveAndFlush(application);
        } catch (org.springframework.dao.DataIntegrityViolationException exception) {
            if (UniqueConstraintViolationDetector.isExpectedUniqueViolation(
                    exception, APPLICATION_JOB_CANDIDATE_CONSTRAINTS)) {
                throw new ConflictException("Candidate has already applied to this job");
            }
            throw exception;
        }
    }

    /**
     * Returns applications for a job owned by the authenticated HR user.
     *
     * @param hrId authenticated HR user id
     * @param jobId job id
     * @param pageable pagination and sorting options
     * @return paged application summaries
     * @throws ResourceNotFoundException when the job does not exist or is not owned by the HR user
     */
    @Transactional
    public Page<ApplicationSummaryResponse> getApplicationsByJob(
            Long hrId, Long jobId, Pageable pageable) {
        Job job =
                jobRepository
                        .findByIdAndHr_Id(jobId, hrId)
                        .orElseThrow(() -> new ResourceNotFoundException("Job", jobId));
        Page<ApplicationSummaryResponse> applications =
                applicationRepository.findSummariesByJobId(jobId, pageable);

        // BR-07: HR access to candidate PII must be traceable without copying PII to the log.
        auditLogService.recordJobApplicationsView(
                job.getHr(), jobId, applications.getNumberOfElements());
        return applications;
    }

    /**
     * Returns an application detail for a job owned by the authenticated HR user.
     *
     * @param hrId authenticated HR user id
     * @param jobId job id
     * @param applicationId application id
     * @return application detail
     * @throws ResourceNotFoundException when the application does not belong to the HR user's job
     */
    @Transactional
    public ApplicationDetailResponse getApplicationDetail(
            Long hrId, Long jobId, Long applicationId) {
        Application application = findApplicationForHr(hrId, jobId, applicationId);

        // BR-07: HR access to one candidate record must be traceable without storing PII in audit.
        auditLogService.recordApplicationView(application.getJob().getHr(), applicationId, jobId);
        return toApplicationDetailResponse(application);
    }

    /**
     * Opens the original PDF attached to an application for the HR user who owns its job.
     *
     * @param hrId authenticated HR user id
     * @param jobId job that scopes access to the application
     * @param applicationId application whose resume is requested
     * @return resume content stream and safe response metadata; caller must close the stream
     * @throws ResourceNotFoundException when the application is not part of the HR user's job
     */
    @Transactional
    public ResumeFileDownload getResumeFileForHr(Long hrId, Long jobId, Long applicationId) {
        Application application = findApplicationForHr(hrId, jobId, applicationId);
        Resume resume = application.getResume();

        // BR-07 and SE-06: Never expose an object-storage key or file to another HR's job.
        InputStream content = storageService.download(resume.getFilePath());
        auditLogService.recordResumeView(
                application.getJob().getHr(), resume.getId(), applicationId, jobId);

        return new ResumeFileDownload(content, resume.getFileName(), resume.getFileSize());
    }

    /**
     * Returns a candidate's own applications without exposing applications of other candidates.
     *
     * @param candidateId authenticated candidate user id
     * @param pageable pagination and sorting options
     * @return paged application summaries for the authenticated candidate
     */
    @Transactional(readOnly = true)
    public Page<CandidateApplicationSummaryResponse> getMyApplications(
            Long candidateId, Pageable pageable) {
        return applicationRepository.findCandidateSummariesByCandidateId(candidateId, pageable);
    }

    /**
     * Returns one application only when it is owned by the authenticated candidate.
     *
     * @param candidateId authenticated candidate user id
     * @param applicationId application id
     * @return owned application detail
     * @throws ResourceNotFoundException when the application does not belong to the candidate
     */
    @Transactional(readOnly = true)
    public ApplicationDetailResponse getMyApplicationDetail(Long candidateId, Long applicationId) {
        Application application =
                applicationRepository
                        .findByIdAndCandidate_Id(applicationId, candidateId)
                        .orElseThrow(
                                () -> new ResourceNotFoundException("Application", applicationId));
        return toApplicationDetailResponse(application);
    }

    private Application findApplicationForHr(Long hrId, Long jobId, Long applicationId) {
        return applicationRepository
                .findByIdAndJob_IdAndJob_Hr_Id(applicationId, jobId, hrId)
                .orElseThrow(() -> new ResourceNotFoundException("Application", applicationId));
    }
}
