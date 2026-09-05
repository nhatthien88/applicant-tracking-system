package com.tnt.hire_vn.application.repository;

import com.tnt.hire_vn.application.dto.response.ApplicationSummaryResponse;
import com.tnt.hire_vn.application.dto.response.CandidateApplicationSummaryResponse;
import com.tnt.hire_vn.application.entity.Application;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface ApplicationRepository extends JpaRepository<Application, Long> {

    boolean existsByJob_IdAndCandidate_Id(Long jobId, Long candidateId);

    @Query(
            value =
                    """
                select new com.tnt.hire_vn.application.dto.response.ApplicationSummaryResponse(
                    application.id,
                    candidate.id,
                    profile.fullName,
                    candidate.email,
                    resume.id,
                    resume.fileName,
                    application.status,
                    application.createdAt
                )
                from Application application
                join application.candidate candidate
                left join UserProfile profile on profile.user.id = candidate.id
                join application.resume resume
                where application.job.id = :jobId
                """,
            countQuery =
                    """
                select count(application)
                from Application application
                where application.job.id = :jobId
                """)
    Page<ApplicationSummaryResponse> findSummariesByJobId(
            @Param("jobId") Long jobId, Pageable pageable);

    @Query(
            value =
                    """
                select new com.tnt.hire_vn.application.dto.response.CandidateApplicationSummaryResponse(
                    application.id,
                    new com.tnt.hire_vn.application.dto.response.JobInfoResponse(
                        job.id,
                        job.title
                    ),
                    resume.id,
                    resume.fileName,
                    application.status,
                    application.createdAt,
                    application.updatedAt
                )
                from Application application
                join application.job job
                join application.resume resume
                where application.candidate.id = :candidateId
                """,
            countQuery =
                    """
                select count(application)
                from Application application
                where application.candidate.id = :candidateId
                """)
    Page<CandidateApplicationSummaryResponse> findCandidateSummariesByCandidateId(
            @Param("candidateId") Long candidateId, Pageable pageable);

    @EntityGraph(attributePaths = {"job", "candidate", "resume"})
    Optional<Application> findByIdAndJob_IdAndJob_Hr_Id(Long applicationId, Long jobId, Long hrId);

    @EntityGraph(attributePaths = {"job", "candidate", "resume"})
    Optional<Application> findByIdAndCandidate_Id(Long applicationId, Long candidateId);

    @EntityGraph(attributePaths = {"job", "candidate", "resume"})
    List<Application> findByJob_IdOrderByCreatedAtAsc(Long jobId);
}
