package com.tnt.hire_vn.resume.repository;

import com.tnt.hire_vn.resume.entity.ParsedResume;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ParsedResumeRepository extends JpaRepository<ParsedResume, Long> {
    Optional<ParsedResume> findByResume_Id(Long resumeId);

    boolean existsByResume_Id(Long resumeId);

    List<ParsedResume> findByResume_IdIn(Collection<Long> resumeIds);
}
