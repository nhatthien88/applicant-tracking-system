package com.tnt.hire_vn.application.repository;

import com.tnt.hire_vn.application.entity.ApplicationStatusHistory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ApplicationStatusHistoryRepository
        extends JpaRepository<ApplicationStatusHistory, Long> {

    Page<ApplicationStatusHistory> findByApplication_IdOrderByCreatedAtAsc(
            Long applicationId, Pageable pageable);
}
