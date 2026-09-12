package com.tnt.hire_vn.job.repository;

import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.job.enums.JobStatus;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface JobRepository extends JpaRepository<Job, Long> {

    Page<Job> findByJobStatus(JobStatus jobStatus, Pageable pageable);

    Page<Job> findByHr_Id(Long hrId, Pageable pageable);

    Page<Job> findByHr_IdAndJobStatus(Long hrId, JobStatus jobStatus, Pageable pageable);

    Optional<Job> findByIdAndHr_Id(Long jobId, Long hrId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select job from Job job where job.id = :jobId and job.hr.id = :hrId")
    Optional<Job> findByIdAndHr_IdForUpdate(@Param("jobId") Long jobId, @Param("hrId") Long hrId);

    Optional<Job> findByIdAndJobStatus(Long jobId, JobStatus jobStatus);
}
