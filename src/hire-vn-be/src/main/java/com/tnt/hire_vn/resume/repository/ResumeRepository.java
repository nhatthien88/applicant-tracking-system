package com.tnt.hire_vn.resume.repository;

import com.tnt.hire_vn.resume.entity.Resume;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ResumeRepository extends JpaRepository<Resume, Long> {

    long countByCandidate_Id(Long candidateId);

    List<Resume> findByCandidate_IdOrderByCreatedAtDesc (Long candidateId);

    Optional<Resume> findByIdAndCandidate_Id(Long resumeId, Long candidateId);
}
