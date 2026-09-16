package com.tnt.hire_vn.matching.entity;

import com.tnt.hire_vn.common.entity.BaseEntity;
import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.matching.enums.MatchingRecalculationJobStatus;
import com.tnt.hire_vn.user.entity.User;
import jakarta.persistence.*;
import java.time.Instant;
import lombok.*;

@Entity
@Table(name = "matching_recalculation_jobs")
@Getter
@Setter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class MatchingRecalculationJob extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "job_id", nullable = false)
    private Job job;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "requested_by", nullable = false)
    private User requestedBy;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "job_status", nullable = false, length = 20)
    private MatchingRecalculationJobStatus status = MatchingRecalculationJobStatus.QUEUED;

    @Column(name = "eligible_application_count")
    private Integer eligibleApplicationCount;

    @Column(name = "recalculated_count")
    private Integer recalculatedCount;

    @Column(name = "started_at")
    private Instant startedAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "error_code", length = 100)
    private String errorCode;
}
