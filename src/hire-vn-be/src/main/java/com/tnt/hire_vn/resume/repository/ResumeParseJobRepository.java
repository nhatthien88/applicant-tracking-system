package com.tnt.hire_vn.resume.repository;

import com.tnt.hire_vn.resume.entity.ResumeParseJob;
import com.tnt.hire_vn.resume.enums.ResumeParseJobStatus;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface ResumeParseJobRepository extends JpaRepository<ResumeParseJob, Long> {
    List<ResumeParseJob> findByResume_IdAndStatusIn(
            Long resumeId, Collection<ResumeParseJobStatus> statuses);

    long countByStartedAtBetween(Instant fromInclusive, Instant toExclusive);

    Optional<ResumeParseJob> findTopByResume_IdOrderByAttemptNumberDesc(Long resumeId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query(
            """
        SELECT job
        FROM ResumeParseJob job
        WHERE job.status = :status
        ORDER BY job.createdAt ASC
        """)
    List<ResumeParseJob> findNextJobsForUpdate(ResumeParseJobStatus status, Pageable pageable);

    @Query(
            """
        SELECT job
        FROM ResumeParseJob job
        JOIN FETCH job.resume
        WHERE job.id = :jobId
        """)
    Optional<ResumeParseJob> findByIdWithResume(@Param("jobId") Long jobId);

    @Query(
            """
        SELECT job.resume.id
        FROM ResumeParseJob job
        WHERE job.id = :jobId
        """)
    Optional<Long> findResumeIdByJobId(@Param("jobId") Long jobId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query(
            """
        SELECT job
        FROM ResumeParseJob job
        JOIN FETCH job.resume
        WHERE job.id = :jobId
        """)
    Optional<ResumeParseJob> findByIdWithResumeForUpdate(@Param("jobId") Long jobId);
}
