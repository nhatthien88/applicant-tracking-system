package com.tnt.hire_vn.resume.entity;

import com.tnt.hire_vn.common.entity.BaseEntity;
import com.tnt.hire_vn.resume.enums.ParsingStatus;
import com.tnt.hire_vn.user.entity.User;
import jakarta.persistence.*;
import java.time.Instant;
import lombok.*;

@Entity
@Table(name = "resumes")
@Getter
@Setter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class Resume extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "candidate_id", nullable = false)
    private User candidate;

    @Column(name = "file_path", nullable = false)
    private String filePath;

    @Column(name = "file_name", nullable = false)
    private String fileName;

    @Column(name = "file_type", nullable = false, length = 20)
    private String fileType;

    @Column(name = "file_size", nullable = false)
    private Long fileSize;

    // BR-02: Uploaded resumes start pending extraction before matching can use structured data.
    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "parsing_status", nullable = false, length = 20)
    private ParsingStatus parsingStatus = ParsingStatus.PENDING;

    @Column(name = "parsing_error", columnDefinition = "TEXT")
    private String parsingError;

    @Column(name = "deleted_at")
    private Instant deletedAt;
}
