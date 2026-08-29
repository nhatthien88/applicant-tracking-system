package com.tnt.hire_vn.resume.repository;

import com.tnt.hire_vn.resume.entity.Resume;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface ResumeRepository extends JpaRepository<Resume, Long> {

    long countByCandidate_IdAndDeletedAtIsNull(Long candidateId);

    List<Resume> findByCandidate_IdAndDeletedAtIsNullOrderByCreatedAtDesc(Long candidateId);

    Optional<Resume> findByIdAndCandidate_IdAndDeletedAtIsNull(Long resumeId, Long candidateId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query(
            """
        SELECT resume
        FROM Resume resume
        WHERE resume.id = :resumeId
        """)
    Optional<Resume> findByIdForUpdate(@Param("resumeId") Long resumeId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query(
            """
        SELECT resume
        FROM Resume resume
        WHERE resume.id = :resumeId
          AND resume.candidate.id = :candidateId
          AND resume.deletedAt IS NULL
        """)
    Optional<Resume> findActiveOwnedByIdForUpdate(
            @Param("resumeId") Long resumeId, @Param("candidateId") Long candidateId);
}
