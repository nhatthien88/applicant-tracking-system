package com.tnt.hire_vn.matching.service;

import com.tnt.hire_vn.application.entity.Application;
import com.tnt.hire_vn.application.repository.ApplicationRepository;
import com.tnt.hire_vn.common.ai.embedding.EmbeddingClient;
import com.tnt.hire_vn.common.ai.embedding.EmbeddingClient.EmbeddingDescriptor;
import com.tnt.hire_vn.common.ai.embedding.EmbeddingClient.EmbeddingResult;
import com.tnt.hire_vn.common.ai.embedding.config.GeminiEmbeddingProperties;
import com.tnt.hire_vn.common.audit.service.AuditLogService;
import com.tnt.hire_vn.common.exception.BadRequestException;
import com.tnt.hire_vn.common.exception.ConflictException;
import com.tnt.hire_vn.common.exception.ResourceNotFoundException;
import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.job.repository.JobRepository;
import com.tnt.hire_vn.matching.dto.request.UpdateMatchingConfigRequest;
import com.tnt.hire_vn.matching.dto.response.MatchResultResponse;
import com.tnt.hire_vn.matching.dto.response.MatchingConfigResponse;
import com.tnt.hire_vn.matching.dto.response.MatchingRecalculationResponse;
import com.tnt.hire_vn.matching.repository.MatchingDataRepository;
import com.tnt.hire_vn.matching.repository.MatchingDataRepository.MatchResult;
import com.tnt.hire_vn.matching.repository.MatchingDataRepository.MatchingConfig;
import com.tnt.hire_vn.matching.repository.MatchingDataRepository.StoredMatchResult;
import com.tnt.hire_vn.resume.entity.ParsedResume;
import com.tnt.hire_vn.resume.enums.ReviewStatus;
import com.tnt.hire_vn.resume.repository.ParsedResumeRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class MatchingService {

    private static final BigDecimal ONE_HUNDRED = BigDecimal.valueOf(100);

    private final JobRepository jobRepository;
    private final ApplicationRepository applicationRepository;
    private final ParsedResumeRepository parsedResumeRepository;
    private final MatchingDataRepository matchingDataRepository;
    private final EmbeddingClient embeddingClient;
    private final GeminiEmbeddingProperties embeddingProperties;
    private final MatchingContentBuilder contentBuilder;
    private final MatchScoreCalculator scoreCalculator;
    private final MatchingResultWriter matchingResultWriter;
    private final AuditLogService auditLogService;
    private final Clock clock;

    /**
     * Returns the matching configuration for an HR-owned job, creating only the documented default
     * configuration when it does not exist yet.
     *
     * @param hrId authenticated HR user identifier
     * @param jobId job identifier in the HR route
     * @return matching weights, thresholds, and optimistic-lock version
     * @throws ResourceNotFoundException when the HR does not own the job
     */
    public MatchingConfigResponse getConfig(Long hrId, Long jobId) {
        getOwnedJob(hrId, jobId);
        return toConfigResponse(matchingDataRepository.getOrCreateConfig(jobId));
    }

    /**
     * Updates the weights and rank thresholds for an HR-owned job using optimistic locking.
     *
     * @param hrId authenticated HR user identifier
     * @param jobId job identifier in the HR route
     * @param request requested values and the version displayed to the HR user
     * @return saved configuration with its incremented version
     * @throws BadRequestException when weights do not total 100 or thresholds are invalid
     * @throws ConflictException when another HR action updated the configuration first
     * @throws ResourceNotFoundException when the HR does not own the job
     */
    @Transactional
    public MatchingConfigResponse updateConfig(
            Long hrId, Long jobId, UpdateMatchingConfigRequest request) {
        Job job = getOwnedJob(hrId, jobId);
        validateConfig(request);
        MatchingConfig requestedConfig = toConfig(request);
        matchingDataRepository.getOrCreateConfig(jobId);
        if (!matchingDataRepository.updateConfig(jobId, requestedConfig, request.version())) {
            throw new ConflictException(
                    "Matching configuration has been updated. Reload it first.");
        }

        MatchingConfig savedConfig = matchingDataRepository.findConfig(jobId).orElseThrow();
        auditLogService.recordMatchingConfigUpdate(job.getHr(), jobId, savedConfig.version());
        return toConfigResponse(savedConfig);
    }

    /**
     * Generates cached Gemini embeddings and score results for every reviewed resume of an HR-owned
     * job. It never changes an application status or rejects a candidate.
     *
     * @param hrId authenticated HR user identifier
     * @param jobId job identifier in the HR route
     * @return count of reviewed applications and results calculated at the UTC timestamp
     * @throws BadRequestException when the reviewed application count exceeds the configured
     *     free-tier run limit
     * @throws ResourceNotFoundException when the HR does not own the job
     */
    public MatchingRecalculationResponse recalculateMatches(Long hrId, Long jobId) {
        Job job = getOwnedJob(hrId, jobId);
        MatchingConfig config = matchingDataRepository.getOrCreateConfig(jobId);
        List<Application> applications =
                applicationRepository.findByJob_IdOrderByCreatedAtAsc(jobId);
        Map<Long, ParsedResume> parsedResumes = getParsedResumesByResumeId(applications);
        List<Application> eligibleApplications =
                applications.stream()
                        .filter(
                                application ->
                                        isReviewed(
                                                parsedResumes.get(application.getResume().getId())))
                        .toList();
        validateRunSize(eligibleApplications.size());
        if (eligibleApplications.isEmpty()) {
            matchingResultWriter.saveResults(job.getHr(), jobId, List.of());
            return new MatchingRecalculationResponse(0, 0, Instant.now(clock));
        }

        String jobContent = contentBuilder.buildJobContent(job);
        String jobContentHash = contentBuilder.sha256(jobContent);
        ensureJobEmbedding(jobId, jobContentHash, jobContent);
        Instant calculatedAt = Instant.now(clock);
        List<MatchResult> results =
                eligibleApplications.stream()
                        .map(
                                application ->
                                        calculateApplication(
                                                job,
                                                application,
                                                parsedResumes.get(application.getResume().getId()),
                                                jobContent,
                                                jobContentHash,
                                                config,
                                                calculatedAt))
                        .toList();

        // BR-03: results inform HR review only; this flow does not change application status.
        matchingResultWriter.saveResults(job.getHr(), jobId, results);
        return new MatchingRecalculationResponse(
                eligibleApplications.size(), eligibleApplications.size(), calculatedAt);
    }

    /**
     * Runs a previously authorized recalculation in the background worker.
     *
     * @param jobId job identifier stored in the persistent worker job
     * @return count of reviewed applications and results calculated at the UTC timestamp
     * @throws ResourceNotFoundException when the stored job no longer exists
     */
    @Transactional
    public MatchingRecalculationResponse recalculateMatchesForWorker(Long jobId) {
        Job job =
                jobRepository
                        .findById(jobId)
                        .orElseThrow(() -> new ResourceNotFoundException("Job", jobId));
        return recalculateMatches(job.getHr().getId(), jobId);
    }

    /**
     * Returns a pageable, score-descending ranking for one HR-owned job. The payload includes the
     * candidate display name but does not expose raw CV data.
     *
     * @param hrId authenticated HR user identifier
     * @param jobId job identifier in the HR route
     * @param pageable requested page and page size
     * @return page of ranked score explanations
     * @throws ResourceNotFoundException when the HR does not own the job
     */
    public Page<MatchResultResponse> getMatchResults(Long hrId, Long jobId, Pageable pageable) {
        Job job = getOwnedJob(hrId, jobId);
        // BR-07: validate job ownership before loading candidate display names.
        Page<StoredMatchResult> storedResults =
                matchingDataRepository.findResultsByJobId(jobId, pageable);
        List<MatchResultResponse> results =
                IntStream.range(0, storedResults.getNumberOfElements())
                        .mapToObj(
                                index ->
                                        toMatchResultResponse(
                                                Math.toIntExact(pageable.getOffset() + index + 1),
                                                storedResults.getContent().get(index)))
                        .toList();
        auditLogService.recordMatchResultsView(job.getHr(), jobId);
        return new PageImpl<>(results, pageable, storedResults.getTotalElements());
    }

    private MatchResult calculateApplication(
            Job job,
            Application application,
            ParsedResume parsedResume,
            String jobContent,
            String jobContentHash,
            MatchingConfig config,
            Instant calculatedAt) {
        String resumeContent = contentBuilder.buildResumeContent(parsedResume);
        String resumeContentHash = contentBuilder.sha256(resumeContent);
        ensureParsedResumeEmbedding(parsedResume.getId(), resumeContentHash, resumeContent);
        double semanticSimilarity =
                matchingDataRepository.getSemanticSimilarity(job.getId(), parsedResume.getId());
        MatchScoreCalculator.MatchScores scores =
                scoreCalculator.calculate(job, parsedResume, semanticSimilarity, config);
        return new MatchResult(
                application.getId(),
                scores.overallScore(),
                scores.skillsScore(),
                scores.experienceScore(),
                scores.educationScore(),
                scores.category(),
                contentBuilder.toJson(scores.matchedSkills()),
                contentBuilder.toJson(scores.missingSkills()),
                contentBuilder.toJson(scores.explanation()),
                contentBuilder.sha256(
                        jobContentHash + ":" + resumeContentHash + ":" + config.version()),
                config.version(),
                calculatedAt);
    }

    private void validateRunSize(int reviewedApplicationCount) {
        int maximumCandidates = embeddingProperties.maxCandidatesPerRun();
        if (reviewedApplicationCount > maximumCandidates) {
            throw new BadRequestException(
                    "A matching run supports at most %d reviewed applications"
                            .formatted(maximumCandidates));
        }
    }

    private Job getOwnedJob(Long hrId, Long jobId) {
        return jobRepository
                .findByIdAndHr_Id(jobId, hrId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", jobId));
    }

    private Map<Long, ParsedResume> getParsedResumesByResumeId(List<Application> applications) {
        Collection<Long> resumeIds =
                applications.stream().map(application -> application.getResume().getId()).toList();
        return parsedResumeRepository.findByResume_IdIn(resumeIds).stream()
                .collect(
                        Collectors.toMap(
                                parsedResume -> parsedResume.getResume().getId(), value -> value));
    }

    private boolean isReviewed(ParsedResume parsedResume) {
        return parsedResume != null && parsedResume.getReviewStatus() == ReviewStatus.REVIEWED;
    }

    private void ensureJobEmbedding(Long jobId, String contentHash, String content) {
        if (hasCurrentEmbedding(matchingDataRepository.findJobEmbedding(jobId), contentHash)) {
            return;
        }
        EmbeddingResult embedding = embeddingClient.embed(content);
        matchingDataRepository.upsertJobEmbedding(
                jobId, contentHash, embedding, Instant.now(clock));
    }

    private void ensureParsedResumeEmbedding(
            Long parsedResumeId, String contentHash, String content) {
        if (hasCurrentEmbedding(
                matchingDataRepository.findParsedResumeEmbedding(parsedResumeId), contentHash)) {
            return;
        }
        EmbeddingResult embedding = embeddingClient.embed(content);
        matchingDataRepository.upsertParsedResumeEmbedding(
                parsedResumeId, contentHash, embedding, Instant.now(clock));
    }

    private boolean hasCurrentEmbedding(
            java.util.Optional<MatchingDataRepository.EmbeddingMetadata> storedEmbedding,
            String contentHash) {
        EmbeddingDescriptor expected = embeddingClient.descriptor();
        return storedEmbedding
                .filter(metadata -> metadata.contentHash().equals(contentHash))
                .filter(metadata -> metadata.provider().equals(expected.provider()))
                .filter(metadata -> metadata.model().equals(expected.model()))
                .filter(metadata -> metadata.dimensions() == expected.dimensions())
                .isPresent();
    }

    private void validateConfig(UpdateMatchingConfigRequest request) {
        BigDecimal total =
                request.skillsWeight()
                        .add(request.experienceWeight())
                        .add(request.educationWeight());
        if (total.compareTo(ONE_HUNDRED) != 0) {
            throw new BadRequestException("Matching weights must total exactly 100");
        }
        if (request.strongThreshold().compareTo(request.potentialThreshold()) < 0) {
            throw new BadRequestException(
                    "Strong threshold must be greater than or equal to potential threshold");
        }
    }

    private MatchingConfig toConfig(UpdateMatchingConfigRequest request) {
        return new MatchingConfig(
                request.version(),
                request.skillsWeight(),
                request.experienceWeight(),
                request.educationWeight(),
                request.strongThreshold(),
                request.potentialThreshold());
    }

    private MatchingConfigResponse toConfigResponse(MatchingConfig config) {
        return new MatchingConfigResponse(
                config.version(),
                config.skillsWeight(),
                config.experienceWeight(),
                config.educationWeight(),
                config.strongThreshold(),
                config.potentialThreshold());
    }

    private MatchResultResponse toMatchResultResponse(int rank, StoredMatchResult result) {
        return new MatchResultResponse(
                rank,
                result.applicationId(),
                result.candidateId(),
                result.candidateFullName(),
                result.overallScore(),
                result.skillsScore(),
                result.experienceScore(),
                result.educationScore(),
                result.matchCategory(),
                contentBuilder.readStringList(result.matchedSkillsJson()),
                contentBuilder.readStringList(result.missingSkillsJson()),
                contentBuilder.readMap(result.explanationJson()),
                result.calculatedAt());
    }
}
