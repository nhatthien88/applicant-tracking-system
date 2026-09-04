package com.tnt.hire_vn.application.service;

import com.tnt.hire_vn.application.dto.request.UpdateApplicationStatusRequest;
import com.tnt.hire_vn.application.dto.response.ApplicationStatusHistoryResponse;
import com.tnt.hire_vn.application.entity.Application;
import com.tnt.hire_vn.application.entity.ApplicationStatusHistory;
import com.tnt.hire_vn.application.enums.ApplicationStatus;
import com.tnt.hire_vn.application.repository.ApplicationRepository;
import com.tnt.hire_vn.application.repository.ApplicationStatusHistoryRepository;
import com.tnt.hire_vn.common.audit.service.AuditLogService;
import com.tnt.hire_vn.common.exception.BadRequestException;
import com.tnt.hire_vn.common.exception.ResourceNotFoundException;
import com.tnt.hire_vn.resume.enums.ReviewStatus;
import com.tnt.hire_vn.resume.repository.ParsedResumeRepository;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.repository.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ApplicationStatusService {
    private final ApplicationRepository applicationRepository;
    private final ApplicationStatusHistoryRepository applicationStatusHistoryRepository;
    private final ParsedResumeRepository parsedResumeRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;
    private final Clock clock;

    /**
     * Updates an application's status when the authenticated HR owns its job.
     *
     * @param hrId authenticated HR user identifier
     * @param jobId job identifier in the HR route
     * @param applicationId application identifier in the HR route
     * @param request requested status
     * @return the updated application status
     * @throws ResourceNotFoundException when the HR does not own the application
     * @throws BadRequestException when the resume has not been reviewed
     */
    @Transactional
    public ApplicationStatus updateStatusForHr(
            Long hrId, Long jobId, Long applicationId, UpdateApplicationStatusRequest request) {
        Application application =
                applicationRepository
                        .findByIdAndJob_IdAndJob_Hr_Id(applicationId, jobId, hrId)
                        .orElseThrow(
                                () -> new ResourceNotFoundException("Application", applicationId));
        User hr =
                userRepository
                        .findById(hrId)
                        .orElseThrow(() -> new ResourceNotFoundException("HR", hrId));
        return updateStatus(application, hr, request.status());
    }

    /**
     * Updates any application's status for an authenticated administrator.
     *
     * @param adminId authenticated administrator identifier
     * @param applicationId application identifier
     * @param request requested status
     * @return the updated application status
     * @throws ResourceNotFoundException when the administrator or application does not exist
     * @throws BadRequestException when the resume has not been reviewed
     */
    @Transactional
    public ApplicationStatus updateStatusForAdmin(
            Long adminId, Long applicationId, UpdateApplicationStatusRequest request) {
        Application application =
                applicationRepository
                        .findById(applicationId)
                        .orElseThrow(
                                () -> new ResourceNotFoundException("Application", applicationId));
        User admin =
                userRepository
                        .findById(adminId)
                        .orElseThrow(() -> new ResourceNotFoundException("Admin", adminId));
        return updateStatus(application, admin, request.status());
    }

    /**
     * Returns append-only status history for an application in an HR-owned job.
     *
     * @param hrId authenticated HR user identifier
     * @param jobId job identifier in the HR route
     * @param applicationId application identifier in the HR route
     * @return ordered status history without candidate PII
     * @throws ResourceNotFoundException when the HR does not own the application
     */
    @Transactional(readOnly = true)
    public List<ApplicationStatusHistoryResponse> getHistoryForHr(
            Long hrId, Long jobId, Long applicationId) {
        getOwnedApplication(hrId, jobId, applicationId);
        return toHistoryResponses(applicationId);
    }

    /**
     * Returns append-only status history for an administrator.
     *
     * @param applicationId application identifier
     * @return ordered status history without candidate PII
     * @throws ResourceNotFoundException when the application does not exist
     */
    @Transactional(readOnly = true)
    public List<ApplicationStatusHistoryResponse> getHistoryForAdmin(Long applicationId) {
        applicationRepository
                .findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Application", applicationId));
        return toHistoryResponses(applicationId);
    }

    private ApplicationStatus updateStatus(
            Application application, User actor, ApplicationStatus requestedStatus) {
        requireReviewedResume(application);
        ApplicationStatus previousStatus = application.getStatus();
        if (previousStatus == requestedStatus) {
            return previousStatus;
        }

        Instant changedAt = clock.instant();
        // BR-08: only an authorized HR owner or administrator can change an application
        // status.
        application.setStatus(requestedStatus);
        application.setReviewedBy(actor);
        application.setReviewedAt(changedAt);
        applicationRepository.save(application);

        applicationStatusHistoryRepository.save(
                ApplicationStatusHistory.builder()
                        .application(application)
                        .fromStatus(previousStatus)
                        .toStatus(requestedStatus)
                        .changedBy(actor)
                        .build());
        auditLogService.recordApplicationStatusChange(
                actor, application.getId(), previousStatus, requestedStatus, changedAt);
        return requestedStatus;
    }

    private void requireReviewedResume(Application application) {
        boolean isReviewed =
                parsedResumeRepository
                        .findByResume_Id(application.getResume().getId())
                        .map(
                                parsedResume ->
                                        parsedResume.getReviewStatus() == ReviewStatus.REVIEWED)
                        .orElse(false);
        if (!isReviewed) {
            // BR-03: an HR must review AI extraction before it informs a hiring decision.
            throw new BadRequestException("Parsed resume must be reviewed before changing status");
        }
    }

    private Application getOwnedApplication(Long hrId, Long jobId, Long applicationId) {
        return applicationRepository
                .findByIdAndJob_IdAndJob_Hr_Id(applicationId, jobId, hrId)
                .orElseThrow(() -> new ResourceNotFoundException("Application", applicationId));
    }

    private List<ApplicationStatusHistoryResponse> toHistoryResponses(Long applicationId) {
        return applicationStatusHistoryRepository
                .findByApplication_IdOrderByCreatedAtAsc(applicationId)
                .stream()
                .map(
                        history ->
                                new ApplicationStatusHistoryResponse(
                                        history.getId(),
                                        history.getFromStatus(),
                                        history.getToStatus(),
                                        history.getChangedBy().getId(),
                                        history.getCreatedAt()))
                .toList();
    }
}
