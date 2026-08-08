package com.tnt.hire_vn.resume.repository;

import com.tnt.hire_vn.resume.entity.Resume;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ResumeRepository extends JpaRepository<Resume, Long> {

    long countByCandidate_Id(Long candidateId);

    List<Resume> findByCandidate_IdOrderByCreatedAtDesc (Long candidateId);

}
