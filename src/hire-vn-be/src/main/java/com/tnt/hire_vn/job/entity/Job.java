package com.tnt.hire_vn.job.entity;

import com.tnt.hire_vn.common.entity.BaseEntity;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.job.enums.JobStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "jobs")
@Getter
@Setter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class Job extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "hr_id", nullable = false)
    private User hr;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(columnDefinition = "TEXT")
    private String requirements;

    @Column(columnDefinition = "TEXT")
    private String benefits;

    private String location;

    private LocalDate deadline;

    @Enumerated(EnumType.STRING)
    @Column(name = "job_status", nullable = false)
    @Builder.Default
    private JobStatus jobStatus = JobStatus.OPEN;

}
