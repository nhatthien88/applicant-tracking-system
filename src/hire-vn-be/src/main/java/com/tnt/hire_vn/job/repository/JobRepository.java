package com.tnt.hire_vn.job.repository;

import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.job.enums.JobStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface JobRepository extends JpaRepository<Job, Long> {

    Page<Job> findByJobStatus (JobStatus jobStatus, Pageable pageable);

    Page<Job> findByHr_Id (Long hrId, Pageable pageable);

    Page<Job> findByHr_IdAndJobStatus(Long hrId, JobStatus jobStatus, Pageable pageable);

    Optional<Job> findByIdAndHr_Id(Long jobId, Long hrId);

    Optional<Job> findByIdAndJobStatus(Long jobId, JobStatus jobStatus);
}
