package com.tnt.hire_vn.application.repository;

import com.tnt.hire_vn.application.entity.ApplicationStatusHistory;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ApplicationStatusHistoryRepository
        extends JpaRepository<ApplicationStatusHistory, Long> {

    List<ApplicationStatusHistory> findByApplication_IdOrderByCreatedAtAsc(Long applicationId);
}
