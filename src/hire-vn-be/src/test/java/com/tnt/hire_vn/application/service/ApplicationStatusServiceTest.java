package com.tnt.hire_vn.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.tnt.hire_vn.application.dto.request.UpdateApplicationStatusRequest;
import com.tnt.hire_vn.application.entity.Application;
import com.tnt.hire_vn.application.entity.ApplicationStatusHistory;
import com.tnt.hire_vn.application.enums.ApplicationStatus;
import com.tnt.hire_vn.application.repository.ApplicationRepository;
import com.tnt.hire_vn.application.repository.ApplicationStatusHistoryRepository;
import com.tnt.hire_vn.common.audit.service.AuditLogService;
import com.tnt.hire_vn.common.exception.BadRequestException;
import com.tnt.hire_vn.common.exception.ResourceNotFoundException;
import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.resume.entity.ParsedResume;
import com.tnt.hire_vn.resume.entity.Resume;
import com.tnt.hire_vn.resume.enums.ReviewStatus;
import com.tnt.hire_vn.resume.repository.ParsedResumeRepository;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.orm.ObjectOptimisticLockingFailureException;

@ExtendWith(MockitoExtension.class)
class ApplicationStatusServiceTest {
    private static final Long HR_ID = 10L;
    private static final Long JOB_ID = 20L;
    private static final Long APPLICATION_ID = 30L;
    private static final Long RESUME_ID = 40L;
    private static final Instant CHANGE_TIME = Instant.parse("2026-09-04T16:30:00Z");
    private static final Instant INITIAL_REVIEW_TIME = Instant.parse("2026-09-03T16:30:00Z");

    @Mock private ApplicationRepository applicationRepository;
    @Mock private ApplicationStatusHistoryRepository applicationStatusHistoryRepository;
    @Mock private ParsedResumeRepository parsedResumeRepository;
    @Mock private UserRepository userRepository;
    @Mock private AuditLogService auditLogService;
    @Mock private Clock clock;

    @InjectMocks private ApplicationStatusService applicationStatusService;

    @Test
    void updateStatusForHr_withReviewedResume_shouldSaveHistoryAndAudit() {
        User hr = createUser(HR_ID, UserRole.HR);
        Application application = createApplication(hr, ApplicationStatus.PENDING);
        ParsedResume parsedResume =
                createParsedResume(application.getResume(), ReviewStatus.REVIEWED);

        when(applicationRepository.findByIdAndJob_IdAndJob_Hr_Id(APPLICATION_ID, JOB_ID, HR_ID))
                .thenReturn(Optional.of(application));
        when(userRepository.findById(HR_ID)).thenReturn(Optional.of(hr));
        when(parsedResumeRepository.findByResume_Id(RESUME_ID))
                .thenReturn(Optional.of(parsedResume));
        when(clock.instant()).thenReturn(CHANGE_TIME);

        ApplicationStatus result =
                applicationStatusService.updateStatusForHr(
                        HR_ID,
                        JOB_ID,
                        APPLICATION_ID,
                        new UpdateApplicationStatusRequest(ApplicationStatus.ACCEPTED));

        assertEquals(ApplicationStatus.ACCEPTED, result);
        assertEquals(ApplicationStatus.ACCEPTED, application.getStatus());
        assertEquals(hr, application.getReviewedBy());
        assertEquals(CHANGE_TIME, application.getReviewedAt());
        verify(applicationRepository).saveAndFlush(application);

        ArgumentCaptor<ApplicationStatusHistory> historyCaptor =
                ArgumentCaptor.forClass(ApplicationStatusHistory.class);
        verify(applicationStatusHistoryRepository).save(historyCaptor.capture());
        assertEquals(ApplicationStatus.PENDING, historyCaptor.getValue().getFromStatus());
        assertEquals(ApplicationStatus.ACCEPTED, historyCaptor.getValue().getToStatus());
        assertEquals(hr, historyCaptor.getValue().getChangedBy());
        verify(auditLogService)
                .recordApplicationStatusChange(
                        hr,
                        APPLICATION_ID,
                        ApplicationStatus.PENDING,
                        ApplicationStatus.ACCEPTED,
                        CHANGE_TIME);
    }

    @Test
    void updateStatusForHr_withPendingReviewResume_shouldRejectDecision() {
        User hr = createUser(HR_ID, UserRole.HR);
        Application application = createApplication(hr, ApplicationStatus.PENDING);
        ParsedResume parsedResume =
                createParsedResume(application.getResume(), ReviewStatus.PENDING_REVIEW);

        when(applicationRepository.findByIdAndJob_IdAndJob_Hr_Id(APPLICATION_ID, JOB_ID, HR_ID))
                .thenReturn(Optional.of(application));
        when(userRepository.findById(HR_ID)).thenReturn(Optional.of(hr));
        when(parsedResumeRepository.findByResume_Id(RESUME_ID))
                .thenReturn(Optional.of(parsedResume));

        BadRequestException exception =
                assertThrows(
                        BadRequestException.class,
                        () ->
                                applicationStatusService.updateStatusForHr(
                                        HR_ID,
                                        JOB_ID,
                                        APPLICATION_ID,
                                        new UpdateApplicationStatusRequest(
                                                ApplicationStatus.REJECTED)));

        assertEquals(
                "Parsed resume must be reviewed before changing status", exception.getMessage());
        assertEquals(ApplicationStatus.PENDING, application.getStatus());
        verify(applicationRepository, never()).saveAndFlush(any(Application.class));
        verifyNoInteractions(applicationStatusHistoryRepository, auditLogService);
    }

    @Test
    void updateStatusForHr_withReviewedResume_shouldAllowPendingToRejected() {
        User hr = createUser(HR_ID, UserRole.HR);
        Application application = createApplication(hr, ApplicationStatus.PENDING);
        ParsedResume parsedResume =
                createParsedResume(application.getResume(), ReviewStatus.REVIEWED);

        when(applicationRepository.findByIdAndJob_IdAndJob_Hr_Id(APPLICATION_ID, JOB_ID, HR_ID))
                .thenReturn(Optional.of(application));
        when(userRepository.findById(HR_ID)).thenReturn(Optional.of(hr));
        when(parsedResumeRepository.findByResume_Id(RESUME_ID))
                .thenReturn(Optional.of(parsedResume));
        when(clock.instant()).thenReturn(CHANGE_TIME);

        ApplicationStatus result =
                applicationStatusService.updateStatusForHr(
                        HR_ID,
                        JOB_ID,
                        APPLICATION_ID,
                        new UpdateApplicationStatusRequest(ApplicationStatus.REJECTED));

        assertEquals(ApplicationStatus.REJECTED, result);
        assertEquals(ApplicationStatus.REJECTED, application.getStatus());
        verify(applicationRepository).saveAndFlush(application);
        verify(applicationStatusHistoryRepository).save(any(ApplicationStatusHistory.class));
        verify(auditLogService)
                .recordApplicationStatusChange(
                        hr,
                        APPLICATION_ID,
                        ApplicationStatus.PENDING,
                        ApplicationStatus.REJECTED,
                        CHANGE_TIME);
    }

    @Test
    void updateStatusForHr_fromAcceptedToRejected_shouldRejectWithoutSideEffects() {
        assertTerminalTransitionRejected(ApplicationStatus.ACCEPTED, ApplicationStatus.REJECTED);
    }

    @Test
    void updateStatusForHr_fromAcceptedToPending_shouldRejectWithoutSideEffects() {
        assertTerminalTransitionRejected(ApplicationStatus.ACCEPTED, ApplicationStatus.PENDING);
    }

    @Test
    void updateStatusForHr_fromRejectedToAccepted_shouldRejectWithoutSideEffects() {
        assertTerminalTransitionRejected(ApplicationStatus.REJECTED, ApplicationStatus.ACCEPTED);
    }

    @Test
    void updateStatusForHr_fromRejectedToPending_shouldRejectWithoutSideEffects() {
        assertTerminalTransitionRejected(ApplicationStatus.REJECTED, ApplicationStatus.PENDING);
    }

    @Test
    void updateStatusForHr_withApplicationOutsideHrJob_shouldHideRecord() {
        when(applicationRepository.findByIdAndJob_IdAndJob_Hr_Id(APPLICATION_ID, JOB_ID, HR_ID))
                .thenReturn(Optional.empty());

        ResourceNotFoundException exception =
                assertThrows(
                        ResourceNotFoundException.class,
                        () ->
                                applicationStatusService.updateStatusForHr(
                                        HR_ID,
                                        JOB_ID,
                                        APPLICATION_ID,
                                        new UpdateApplicationStatusRequest(
                                                ApplicationStatus.REJECTED)));

        assertEquals("Application not found with id: 30", exception.getMessage());
        verifyNoInteractions(
                userRepository,
                parsedResumeRepository,
                applicationStatusHistoryRepository,
                auditLogService);
    }

    @Test
    void updateStatusForHr_withUnchangedStatus_shouldNotWriteDuplicateHistory() {
        User hr = createUser(HR_ID, UserRole.HR);
        Application application = createApplication(hr, ApplicationStatus.ACCEPTED);
        ParsedResume parsedResume =
                createParsedResume(application.getResume(), ReviewStatus.REVIEWED);

        when(applicationRepository.findByIdAndJob_IdAndJob_Hr_Id(APPLICATION_ID, JOB_ID, HR_ID))
                .thenReturn(Optional.of(application));
        when(userRepository.findById(HR_ID)).thenReturn(Optional.of(hr));
        when(parsedResumeRepository.findByResume_Id(RESUME_ID))
                .thenReturn(Optional.of(parsedResume));

        ApplicationStatus result =
                applicationStatusService.updateStatusForHr(
                        HR_ID,
                        JOB_ID,
                        APPLICATION_ID,
                        new UpdateApplicationStatusRequest(ApplicationStatus.ACCEPTED));

        assertEquals(ApplicationStatus.ACCEPTED, result);
        verify(applicationRepository, never()).saveAndFlush(any(Application.class));
        verifyNoInteractions(applicationStatusHistoryRepository, auditLogService);
    }

    @Test
    void updateStatusForHr_whenApplicationFlushDetectsConflict_shouldNotWriteHistoryOrAudit() {
        User hr = createUser(HR_ID, UserRole.HR);
        Application application = createApplication(hr, ApplicationStatus.PENDING);
        ParsedResume parsedResume =
                createParsedResume(application.getResume(), ReviewStatus.REVIEWED);

        when(applicationRepository.findByIdAndJob_IdAndJob_Hr_Id(APPLICATION_ID, JOB_ID, HR_ID))
                .thenReturn(Optional.of(application));
        when(userRepository.findById(HR_ID)).thenReturn(Optional.of(hr));
        when(parsedResumeRepository.findByResume_Id(RESUME_ID))
                .thenReturn(Optional.of(parsedResume));
        when(clock.instant()).thenReturn(CHANGE_TIME);
        when(applicationRepository.saveAndFlush(application))
                .thenThrow(
                        new ObjectOptimisticLockingFailureException(
                                Application.class, APPLICATION_ID));

        assertThrows(
                ObjectOptimisticLockingFailureException.class,
                () ->
                        applicationStatusService.updateStatusForHr(
                                HR_ID,
                                JOB_ID,
                                APPLICATION_ID,
                                new UpdateApplicationStatusRequest(ApplicationStatus.ACCEPTED)));

        verify(applicationRepository).saveAndFlush(application);
        verifyNoInteractions(applicationStatusHistoryRepository, auditLogService);
    }

    private void assertTerminalTransitionRejected(
            ApplicationStatus currentStatus, ApplicationStatus requestedStatus) {
        User hr = createUser(HR_ID, UserRole.HR);
        User previousReviewer = createUser(HR_ID + 1, UserRole.HR);
        Application application = createApplication(hr, currentStatus);
        application.setReviewedBy(previousReviewer);
        application.setReviewedAt(INITIAL_REVIEW_TIME);
        ParsedResume parsedResume =
                createParsedResume(application.getResume(), ReviewStatus.REVIEWED);

        when(applicationRepository.findByIdAndJob_IdAndJob_Hr_Id(APPLICATION_ID, JOB_ID, HR_ID))
                .thenReturn(Optional.of(application));
        when(userRepository.findById(HR_ID)).thenReturn(Optional.of(hr));
        when(parsedResumeRepository.findByResume_Id(RESUME_ID))
                .thenReturn(Optional.of(parsedResume));

        BadRequestException exception =
                assertThrows(
                        BadRequestException.class,
                        () ->
                                applicationStatusService.updateStatusForHr(
                                        HR_ID,
                                        JOB_ID,
                                        APPLICATION_ID,
                                        new UpdateApplicationStatusRequest(requestedStatus)));

        assertEquals(
                "Application status cannot change from %s to %s"
                        .formatted(currentStatus, requestedStatus),
                exception.getMessage());
        assertEquals(currentStatus, application.getStatus());
        assertEquals(previousReviewer, application.getReviewedBy());
        assertEquals(INITIAL_REVIEW_TIME, application.getReviewedAt());
        verify(clock, never()).instant();
        verify(applicationRepository, never()).saveAndFlush(any(Application.class));
        verifyNoInteractions(applicationStatusHistoryRepository, auditLogService);
    }

    private User createUser(Long id, UserRole role) {
        User user =
                User.builder()
                        .email(role.name().toLowerCase() + "@example.com")
                        .passwordHash("hashed-password")
                        .role(role)
                        .isActive(true)
                        .build();
        user.setId(id);
        return user;
    }

    private Application createApplication(User hr, ApplicationStatus status) {
        Job job = Job.builder().hr(hr).title("Backend Developer").build();
        job.setId(JOB_ID);
        Resume resume =
                Resume.builder()
                        .filePath("resumes/1/resume.pdf")
                        .fileName("resume.pdf")
                        .fileType("PDF")
                        .fileSize(100L)
                        .build();
        resume.setId(RESUME_ID);
        Application application =
                Application.builder().job(job).resume(resume).status(status).build();
        application.setId(APPLICATION_ID);
        return application;
    }

    private ParsedResume createParsedResume(Resume resume, ReviewStatus reviewStatus) {
        return ParsedResume.builder()
                .resume(resume)
                .skills(JsonNodeFactory.instance.arrayNode())
                .experiences(JsonNodeFactory.instance.arrayNode())
                .educations(JsonNodeFactory.instance.arrayNode())
                .rawText("Demo resume")
                .reviewStatus(reviewStatus)
                .build();
    }
}
