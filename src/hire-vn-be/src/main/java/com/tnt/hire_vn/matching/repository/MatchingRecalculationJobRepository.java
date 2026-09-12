package com.tnt.hire_vn.matching.repository;

import com.tnt.hire_vn.matching.entity.MatchingRecalculationJob;
import com.tnt.hire_vn.matching.enums.MatchingRecalculationJobStatus;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MatchingRecalculationJobRepository
        extends JpaRepository<MatchingRecalculationJob, Long> {
    boolean existsByJob_IdAndStatusIn(Long jobId, List<MatchingRecalculationJobStatus> statuses);

    Optional<MatchingRecalculationJob> findFirstByJob_IdAndStatusInOrderByCreatedAtDesc(
            Long jobId, List<MatchingRecalculationJobStatus> statuses);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query(
            "select job from MatchingRecalculationJob job where job.status = :status order by job.createdAt asc")
    List<MatchingRecalculationJob> findNextJobsForUpdate(
            @Param("status") MatchingRecalculationJobStatus status, Pageable pageable);

    @Query("select job from MatchingRecalculationJob job join fetch job.job where job.id = :jobId")
    Optional<MatchingRecalculationJob> findByIdWithJob(@Param("jobId") Long jobId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select job from MatchingRecalculationJob job join fetch job.job where job.id = :jobId")
    Optional<MatchingRecalculationJob> findByIdWithJobForUpdate(@Param("jobId") Long jobId);

    @Query(
            "select job from MatchingRecalculationJob job join fetch job.job "
                    + "where job.id = :jobId and job.job.hr.id = :hrId")
    Optional<MatchingRecalculationJob> findByIdAndJob_Hr_IdWithJob(
            @Param("jobId") Long jobId, @Param("hrId") Long hrId);
}
