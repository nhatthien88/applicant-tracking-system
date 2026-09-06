package com.tnt.hire_vn.matching.service;

import com.tnt.hire_vn.common.audit.service.AuditLogService;
import com.tnt.hire_vn.matching.repository.MatchingDataRepository;
import com.tnt.hire_vn.matching.repository.MatchingDataRepository.MatchResult;
import com.tnt.hire_vn.user.entity.User;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class MatchingResultWriter {

    private final MatchingDataRepository matchingDataRepository;
    private final AuditLogService auditLogService;

    /**
     * Atomically replaces the calculated results and records the HR action after every embedding
     * calculation has completed successfully.
     *
     * @param actor HR user who owns the job
     * @param jobId job whose applications were scored
     * @param results calculated result for each eligible application
     */
    @Transactional
    public void saveResults(User actor, Long jobId, List<MatchResult> results) {
        results.forEach(matchingDataRepository::upsertMatchResult);
        auditLogService.recordJobMatchesRecalculated(actor, jobId, results.size());
    }
}
