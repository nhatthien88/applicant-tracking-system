package com.tnt.hire_vn.common.audit.service;

import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.tnt.hire_vn.common.audit.entity.AuditLog;
import com.tnt.hire_vn.common.audit.enums.AuditAction;
import com.tnt.hire_vn.common.audit.enums.AuditActorType;
import com.tnt.hire_vn.common.audit.enums.AuditEntityType;
import com.tnt.hire_vn.common.audit.repository.AuditLogRepository;
import com.tnt.hire_vn.user.entity.User;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuditLogService {
    private static final JsonNodeFactory JSON = JsonNodeFactory.instance;

    private final AuditLogRepository auditLogRepository;

    /**
     * Records a candidate soft-deleting a resume without storing resume content or personal data.
     *
     * @param actor candidate who requested the deletion
     * @param resumeId deleted resume id
     * @param deletedAt deletion timestamp
     * @param interruptedParseJobCount number of interrupted parse tasks
     */
    @Transactional
    public void recordResumeSoftDeletion(
            User actor, Long resumeId, Instant deletedAt, int interruptedParseJobCount) {
        ObjectNode beforeState = JSON.objectNode().put("deleted", false);
        ObjectNode afterState =
                JSON.objectNode().put("deleted", true).put("deletedAt", deletedAt.toString());
        ObjectNode metadata =
                JSON.objectNode().put("interruptedParseJobCount", interruptedParseJobCount);

        AuditLog auditLog =
                AuditLog.builder()
                        .actor(actor)
                        .actorType(AuditActorType.USER)
                        .action(AuditAction.RESUME_SOFT_DELETED)
                        .entityType(AuditEntityType.RESUME)
                        .entityId(resumeId)
                        .beforeState(beforeState)
                        .afterState(afterState)
                        .metadata(metadata)
                        .build();

        auditLogRepository.save(auditLog);
    }
}
