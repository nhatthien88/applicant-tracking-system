package com.tnt.hire_vn.common.audit.service;

import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.tnt.hire_vn.application.enums.ApplicationStatus;
import com.tnt.hire_vn.common.audit.entity.AuditLog;
import com.tnt.hire_vn.common.audit.enums.AuditAction;
import com.tnt.hire_vn.common.audit.enums.AuditActorType;
import com.tnt.hire_vn.common.audit.enums.AuditEntityType;
import com.tnt.hire_vn.common.audit.repository.AuditLogRepository;
import com.tnt.hire_vn.user.entity.User;
import java.time.Instant;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuditLogService {
    private static final JsonNodeFactory JSON = JsonNodeFactory.instance;

    private final AuditLogRepository auditLogRepository;

    /**
     * Records an administrator viewing account identifiers without copying email or name into the
     * audit data.
     *
     * @param actor administrator who viewed the account page
     * @param returnedUserCount number of accounts returned on the requested page
     */
    @Transactional
    public void recordAdminUsersView(User actor, int returnedUserCount) {
        ObjectNode metadata = JSON.objectNode().put("returnedUserCount", returnedUserCount);
        auditLogRepository.save(
                AuditLog.builder()
                        .actor(actor)
                        .actorType(AuditActorType.USER)
                        .action(AuditAction.ADMIN_USERS_VIEWED)
                        .entityType(AuditEntityType.USER)
                        .entityId(actor.getId())
                        .metadata(metadata)
                        .build());
    }

    /**
     * Records an administrator creating a staff account without copying account PII into the log.
     *
     * @param actor administrator who created the account
     * @param staffUserId created staff account identifier
     */
    @Transactional
    public void recordStaffUserCreation(User actor, Long staffUserId) {
        auditLogRepository.save(
                AuditLog.builder()
                        .actor(actor)
                        .actorType(AuditActorType.USER)
                        .action(AuditAction.STAFF_USER_CREATED)
                        .entityType(AuditEntityType.USER)
                        .entityId(staffUserId)
                        .metadata(JSON.objectNode())
                        .build());
    }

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

    /**
     * Records an HR access to the original resume file without retaining candidate content.
     *
     * @param actor HR user who opened the resume
     * @param resumeId opened resume identifier
     * @param applicationId application through which the file was accessed
     * @param jobId job that scopes the HR user's access
     */
    @Transactional
    public void recordResumeView(User actor, Long resumeId, Long applicationId, Long jobId) {
        ObjectNode metadata =
                JSON.objectNode().put("applicationId", applicationId).put("jobId", jobId);

        auditLogRepository.save(
                AuditLog.builder()
                        .actor(actor)
                        .actorType(AuditActorType.USER)
                        .action(AuditAction.RESUME_VIEWED)
                        .entityType(AuditEntityType.RESUME)
                        .entityId(resumeId)
                        .metadata(metadata)
                        .build());
    }

    /**
     * Records a candidate requesting a new parsing attempt without retaining resume content.
     *
     * @param actor candidate who requested the retry
     * @param resumeId retried resume identifier
     * @param previousAttempt failed parsing attempt number
     * @param retryAttempt newly queued parsing attempt number
     * @param previousErrorCode stable error code from the previous failed attempt
     */
    @Transactional
    public void recordResumeParsingRetry(
            User actor,
            Long resumeId,
            int previousAttempt,
            int retryAttempt,
            String previousErrorCode) {
        ObjectNode beforeState =
                JSON.objectNode()
                        .put("parsingStatus", "FAILED")
                        .put("attemptNumber", previousAttempt);
        ObjectNode afterState =
                JSON.objectNode()
                        .put("parsingStatus", "PENDING")
                        .put("attemptNumber", retryAttempt);
        ObjectNode metadata = JSON.objectNode().put("previousErrorCode", previousErrorCode);

        auditLogRepository.save(
                AuditLog.builder()
                        .actor(actor)
                        .actorType(AuditActorType.USER)
                        .action(AuditAction.RESUME_PARSE_RETRY_REQUESTED)
                        .entityType(AuditEntityType.RESUME)
                        .entityId(resumeId)
                        .beforeState(beforeState)
                        .afterState(afterState)
                        .metadata(metadata)
                        .build());
    }

    /**
     * Records an HR access to the original resume extraction trace without storing candidate data
     * in the log.
     *
     * @param actor HR user who viewed the parsed resume
     * @param parsedResumeId parsed resume identifier
     * @param applicationId application through which the data was accessed
     */
    @Transactional
    public void recordParsedResumeView(User actor, Long parsedResumeId, Long applicationId) {
        ObjectNode metadata = JSON.objectNode();
        metadata.put("applicationId", applicationId);
        metadata.put("sourceTraceIncluded", true);

        auditLogRepository.save(
                AuditLog.builder()
                        .actor(actor)
                        .actorType(AuditActorType.USER)
                        .action(AuditAction.PARSED_RESUME_VIEWED)
                        .entityType(AuditEntityType.PARSED_RESUME)
                        .entityId(parsedResumeId)
                        .metadata(metadata)
                        .build());
    }

    /**
     * Records an HR-reviewed parsed resume update without copying its candidate PII into the audit
     * log.
     *
     * @param actor HR user who reviewed the parsed resume
     * @param parsedResumeId parsed resume identifier
     * @param previousVersion version provided by the HR user
     * @param currentVersion version after the review was stored
     * @param reviewedAt UTC time at which the review was completed
     * @param updatedFields field names changed by the review
     */
    @Transactional
    public void recordParsedResumeReview(
            User actor,
            Long parsedResumeId,
            Long previousVersion,
            Long currentVersion,
            Instant reviewedAt,
            List<String> updatedFields) {
        ObjectNode beforeState = JSON.objectNode();
        beforeState.put("reviewStatus", "PENDING_REVIEW");
        beforeState.put("version", previousVersion);

        ObjectNode afterState = JSON.objectNode();
        afterState.put("reviewStatus", "REVIEWED");
        afterState.put("version", currentVersion);
        afterState.put("reviewedAt", reviewedAt.toString());

        ObjectNode metadata = JSON.objectNode();
        metadata.put("sourceTracePreserved", true);
        updatedFields.forEach(fieldName -> metadata.withArray("updatedFields").add(fieldName));

        auditLogRepository.save(
                AuditLog.builder()
                        .actor(actor)
                        .actorType(AuditActorType.USER)
                        .action(AuditAction.PARSED_RESUME_REVIEWED)
                        .entityType(AuditEntityType.PARSED_RESUME)
                        .entityId(parsedResumeId)
                        .beforeState(beforeState)
                        .afterState(afterState)
                        .metadata(metadata)
                        .build());
    }

    /**
     * Records an HR view of the candidate list for one owned job without retaining candidate PII.
     *
     * @param actor HR user who viewed the list
     * @param jobId job that scoped the list
     * @param returnedApplicationCount number of applications returned on the requested page
     */
    @Transactional
    public void recordJobApplicationsView(User actor, Long jobId, int returnedApplicationCount) {
        ObjectNode metadata =
                JSON.objectNode().put("returnedApplicationCount", returnedApplicationCount);

        auditLogRepository.save(
                AuditLog.builder()
                        .actor(actor)
                        .actorType(AuditActorType.USER)
                        .action(AuditAction.JOB_APPLICATIONS_VIEWED)
                        .entityType(AuditEntityType.JOB)
                        .entityId(jobId)
                        .metadata(metadata)
                        .build());
    }

    /**
     * Records an HR view of one candidate application without copying its PII into the audit log.
     *
     * @param actor HR user who viewed the application
     * @param applicationId viewed application id
     * @param jobId job that scopes the HR user's access
     */
    @Transactional
    public void recordApplicationView(User actor, Long applicationId, Long jobId) {
        ObjectNode metadata = JSON.objectNode().put("jobId", jobId);

        auditLogRepository.save(
                AuditLog.builder()
                        .actor(actor)
                        .actorType(AuditActorType.USER)
                        .action(AuditAction.APPLICATION_VIEWED)
                        .entityType(AuditEntityType.APPLICATION)
                        .entityId(applicationId)
                        .metadata(metadata)
                        .build());
    }

    /**
     * Records a human-initiated application status decision without retaining candidate content.
     *
     * @param actor HR or administrator who changed the status
     * @param applicationId application whose status changed
     * @param previousStatus prior application status
     * @param currentStatus saved application status
     * @param changedAt UTC timestamp of the decision
     */
    @Transactional
    public void recordApplicationStatusChange(
            User actor,
            Long applicationId,
            ApplicationStatus previousStatus,
            ApplicationStatus currentStatus,
            Instant changedAt) {
        ObjectNode beforeState = JSON.objectNode().put("status", previousStatus.name());
        ObjectNode afterState =
                JSON.objectNode()
                        .put("status", currentStatus.name())
                        .put("changedAt", changedAt.toString());
        ObjectNode metadata = JSON.objectNode().put("humanDecision", true);

        auditLogRepository.save(
                AuditLog.builder()
                        .actor(actor)
                        .actorType(AuditActorType.USER)
                        .action(AuditAction.APPLICATION_STATUS_CHANGED)
                        .entityType(AuditEntityType.APPLICATION)
                        .entityId(applicationId)
                        .beforeState(beforeState)
                        .afterState(afterState)
                        .metadata(metadata)
                        .build());
    }

    /**
     * Records a matching configuration update without retaining job or candidate content.
     *
     * @param actor HR user who owns the job
     * @param jobId job whose matching settings changed
     * @param version new configuration version
     */
    @Transactional
    public void recordMatchingConfigUpdate(User actor, Long jobId, Long version) {
        ObjectNode metadata = JSON.objectNode().put("configVersion", version);
        auditLogRepository.save(
                AuditLog.builder()
                        .actor(actor)
                        .actorType(AuditActorType.USER)
                        .action(AuditAction.MATCHING_CONFIG_UPDATED)
                        .entityType(AuditEntityType.JOB_MATCHING_CONFIG)
                        .entityId(jobId)
                        .metadata(metadata)
                        .build());
    }

    /**
     * Records one HR-triggered recalculation without storing the generated ranking or PII.
     *
     * @param actor HR user who owns the job
     * @param jobId job whose reviewed applications were matched
     * @param calculatedCount number of match results written
     */
    @Transactional
    public void recordJobMatchesRecalculated(User actor, Long jobId, int calculatedCount) {
        ObjectNode metadata = JSON.objectNode().put("calculatedCount", calculatedCount);
        auditLogRepository.save(
                AuditLog.builder()
                        .actor(actor)
                        .actorType(AuditActorType.USER)
                        .action(AuditAction.JOB_MATCHES_RECALCULATED)
                        .entityType(AuditEntityType.JOB)
                        .entityId(jobId)
                        .metadata(metadata)
                        .build());
    }

    /**
     * Records an HR viewing score results, which can be used to influence a hiring decision.
     *
     * @param actor HR user who owns the job
     * @param jobId job whose score results were viewed
     */
    @Transactional
    public void recordMatchResultsView(User actor, Long jobId) {
        ObjectNode metadata = JSON.objectNode().put("rankedResultsViewed", true);
        auditLogRepository.save(
                AuditLog.builder()
                        .actor(actor)
                        .actorType(AuditActorType.USER)
                        .action(AuditAction.MATCH_RESULTS_VIEWED)
                        .entityType(AuditEntityType.JOB)
                        .entityId(jobId)
                        .metadata(metadata)
                        .build());
    }
}
