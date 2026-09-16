package com.tnt.hire_vn.matching.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.job.repository.JobRepository;
import com.tnt.hire_vn.matching.entity.MatchingRecalculationJob;
import com.tnt.hire_vn.matching.enums.MatchingRecalculationJobStatus;
import com.tnt.hire_vn.matching.repository.MatchingRecalculationJobRepository;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.enums.UserRole;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class MatchingRecalculationJobServiceTest {

    private static final Long HR_ID = 10L;
    private static final Long JOB_ID = 20L;

    @Mock private MatchingRecalculationJobRepository matchingRecalculationJobRepository;
    @Mock private JobRepository jobRepository;

    private MatchingRecalculationJobService matchingRecalculationJobService;

    @BeforeEach
    void setUp() {
        matchingRecalculationJobService =
                new MatchingRecalculationJobService(
                        matchingRecalculationJobRepository,
                        jobRepository,
                        Clock.fixed(Instant.parse("2026-09-08T10:00:00Z"), ZoneOffset.UTC));
    }

    @Test
    void enqueueAfterResumeReview_withoutActiveJob_shouldQueueOneJob() {
        // Arrange
        Job job = job();
        when(jobRepository.findByIdAndHr_IdForUpdate(JOB_ID, HR_ID)).thenReturn(Optional.of(job));
        when(matchingRecalculationJobRepository.findFirstByJob_IdAndStatusInOrderByCreatedAtDesc(
                        JOB_ID,
                        List.of(
                                MatchingRecalculationJobStatus.QUEUED,
                                MatchingRecalculationJobStatus.PROCESSING)))
                .thenReturn(Optional.empty());
        when(matchingRecalculationJobRepository.saveAndFlush(any(MatchingRecalculationJob.class)))
                .thenAnswer(
                        invocation -> {
                            MatchingRecalculationJob queued = invocation.getArgument(0);
                            queued.setId(30L);
                            return queued;
                        });

        // Act
        var response = matchingRecalculationJobService.enqueueAfterResumeReview(HR_ID, JOB_ID);

        // Assert
        assertEquals(30L, response.id());
        assertEquals(JOB_ID, response.jobId());
        assertEquals(MatchingRecalculationJobStatus.QUEUED, response.status());
        ArgumentCaptor<MatchingRecalculationJob> jobCaptor =
                ArgumentCaptor.forClass(MatchingRecalculationJob.class);
        verify(matchingRecalculationJobRepository).saveAndFlush(jobCaptor.capture());
        assertEquals(job, jobCaptor.getValue().getJob());
        assertEquals(job.getHr(), jobCaptor.getValue().getRequestedBy());
    }

    @Test
    void enqueueAfterResumeReview_withActiveJob_shouldReuseIt() {
        // Arrange
        Job job = job();
        MatchingRecalculationJob activeJob =
                MatchingRecalculationJob.builder().job(job).requestedBy(job.getHr()).build();
        activeJob.setId(31L);
        activeJob.setStatus(MatchingRecalculationJobStatus.PROCESSING);
        when(jobRepository.findByIdAndHr_IdForUpdate(JOB_ID, HR_ID)).thenReturn(Optional.of(job));
        when(matchingRecalculationJobRepository.findFirstByJob_IdAndStatusInOrderByCreatedAtDesc(
                        JOB_ID,
                        List.of(
                                MatchingRecalculationJobStatus.QUEUED,
                                MatchingRecalculationJobStatus.PROCESSING)))
                .thenReturn(Optional.of(activeJob));

        // Act
        var response = matchingRecalculationJobService.enqueueAfterResumeReview(HR_ID, JOB_ID);

        // Assert
        assertEquals(31L, response.id());
        assertEquals(MatchingRecalculationJobStatus.PROCESSING, response.status());
        verify(matchingRecalculationJobRepository, never()).saveAndFlush(any());
    }

    private Job job() {
        User hr =
                User.builder()
                        .email("hr@example.com")
                        .passwordHash("hashed-password")
                        .role(UserRole.HR)
                        .isActive(true)
                        .build();
        hr.setId(HR_ID);
        Job job = Job.builder().hr(hr).title("Data Analyst").build();
        job.setId(JOB_ID);
        return job;
    }
}
