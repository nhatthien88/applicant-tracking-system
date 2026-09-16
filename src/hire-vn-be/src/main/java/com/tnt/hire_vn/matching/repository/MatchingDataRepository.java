package com.tnt.hire_vn.matching.repository;

import com.tnt.hire_vn.common.ai.embedding.EmbeddingClient.EmbeddingResult;
import com.tnt.hire_vn.matching.enums.MatchCategory;
import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class MatchingDataRepository {

    private final JdbcTemplate jdbcTemplate;

    public MatchingDataRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Optional<MatchingConfig> findConfig(Long jobId) {
        return jdbcTemplate
                .query(
                        """
                        select version, skills_weight, experience_weight, education_weight,
                               strong_threshold, potential_threshold
                        from job_matching_configs where job_id = ?
                        """,
                        this::mapConfig,
                        jobId)
                .stream()
                .findFirst();
    }

    public MatchingConfig getOrCreateConfig(Long jobId) {
        jdbcTemplate.update(
                "insert into job_matching_configs (job_id) values (?) on conflict (job_id) do nothing",
                jobId);
        return findConfig(jobId).orElseThrow();
    }

    public boolean updateConfig(Long jobId, MatchingConfig config, Long expectedVersion) {
        return jdbcTemplate.update(
                        """
                        update job_matching_configs
                        set skills_weight = ?, experience_weight = ?, education_weight = ?,
                            strong_threshold = ?, potential_threshold = ?, version = version + 1,
                            updated_at = current_timestamp
                        where job_id = ? and version = ?
                        """,
                        config.skillsWeight(),
                        config.experienceWeight(),
                        config.educationWeight(),
                        config.strongThreshold(),
                        config.potentialThreshold(),
                        jobId,
                        expectedVersion)
                == 1;
    }

    public Optional<EmbeddingMetadata> findJobEmbedding(Long jobId) {
        return findEmbedding("job_embeddings", "job_id", jobId);
    }

    public Optional<EmbeddingMetadata> findParsedResumeEmbedding(Long parsedResumeId) {
        return findEmbedding("parsed_resume_embeddings", "parsed_resume_id", parsedResumeId);
    }

    public void upsertJobEmbedding(
            Long jobId, String contentHash, EmbeddingResult embedding, Instant embeddedAt) {
        jdbcTemplate.update(
                """
                insert into job_embeddings
                    (job_id, content_hash, provider, model, dimensions, embedding, embedded_at)
                values (?, ?, ?, ?, ?, cast(? as vector), ?)
                on conflict (job_id) do update set
                    content_hash = excluded.content_hash, provider = excluded.provider,
                    model = excluded.model, dimensions = excluded.dimensions,
                    embedding = excluded.embedding, embedded_at = excluded.embedded_at
                """,
                jobId,
                contentHash,
                embedding.provider(),
                embedding.model(),
                embedding.values().size(),
                toVectorLiteral(embedding.values()),
                Timestamp.from(embeddedAt));
    }

    public void upsertParsedResumeEmbedding(
            Long parsedResumeId,
            String contentHash,
            EmbeddingResult embedding,
            Instant embeddedAt) {
        jdbcTemplate.update(
                """
                insert into parsed_resume_embeddings
                    (parsed_resume_id, content_hash, provider, model, dimensions, embedding, embedded_at)
                values (?, ?, ?, ?, ?, cast(? as vector), ?)
                on conflict (parsed_resume_id) do update set
                    content_hash = excluded.content_hash, provider = excluded.provider,
                    model = excluded.model, dimensions = excluded.dimensions,
                    embedding = excluded.embedding, embedded_at = excluded.embedded_at
                """,
                parsedResumeId,
                contentHash,
                embedding.provider(),
                embedding.model(),
                embedding.values().size(),
                toVectorLiteral(embedding.values()),
                Timestamp.from(embeddedAt));
    }

    public double getSemanticSimilarity(Long jobId, Long parsedResumeId) {
        Double similarity =
                jdbcTemplate.queryForObject(
                        """
                        select 1 - (job_embedding.embedding <=> resume_embedding.embedding)
                        from job_embeddings job_embedding
                        join parsed_resume_embeddings resume_embedding on true
                        where job_embedding.job_id = ? and resume_embedding.parsed_resume_id = ?
                        """,
                        Double.class,
                        jobId,
                        parsedResumeId);
        if (similarity == null) {
            throw new IllegalStateException("Matching embeddings are unavailable");
        }
        return similarity;
    }

    public void upsertMatchResult(MatchResult result) {
        jdbcTemplate.update(
                """
                insert into application_match_results
                    (application_id, overall_score, skills_score, experience_score, education_score,
                     match_category, matched_skills, missing_skills, explanation, source_hash,
                     config_version, calculated_at)
                values (?, ?, ?, ?, ?, ?, cast(? as jsonb), cast(? as jsonb), cast(? as jsonb), ?, ?, ?)
                on conflict (application_id) do update set
                    overall_score = excluded.overall_score, skills_score = excluded.skills_score,
                    experience_score = excluded.experience_score, education_score = excluded.education_score,
                    match_category = excluded.match_category, matched_skills = excluded.matched_skills,
                    missing_skills = excluded.missing_skills, explanation = excluded.explanation,
                    source_hash = excluded.source_hash, config_version = excluded.config_version,
                    calculated_at = excluded.calculated_at, updated_at = current_timestamp
                """,
                result.applicationId(),
                result.overallScore(),
                result.skillsScore(),
                result.experienceScore(),
                result.educationScore(),
                result.matchCategory().name(),
                result.matchedSkillsJson(),
                result.missingSkillsJson(),
                result.explanationJson(),
                result.sourceHash(),
                result.configVersion(),
                Timestamp.from(result.calculatedAt()));
    }

    public Page<StoredMatchResult> findResultsByJobId(Long jobId, Pageable pageable) {
        long total =
                jdbcTemplate.queryForObject(
                        """
                        select count(*)
                        from application_match_results result
                        join applications application on application.id = result.application_id
                        where application.job_id = ?
                        """,
                        Long.class,
                        jobId);
        List<StoredMatchResult> results =
                jdbcTemplate.query(
                        """
                select result.application_id, application.candidate_id, profile.full_name as candidate_full_name,
                       result.overall_score,
                       result.skills_score, result.experience_score, result.education_score,
                       result.match_category, result.matched_skills::text, result.missing_skills::text,
                       result.explanation::text, result.calculated_at
                from application_match_results result
                join applications application on application.id = result.application_id
                left join user_profiles profile on profile.user_id = application.candidate_id
                where application.job_id = ?
                order by result.overall_score desc, result.application_id asc
                limit ? offset ?
                """,
                        this::mapStoredResult,
                        jobId,
                        pageable.getPageSize(),
                        pageable.getOffset());
        return new PageImpl<>(results, pageable, total);
    }

    private Optional<EmbeddingMetadata> findEmbedding(String table, String idColumn, Long id) {
        return jdbcTemplate
                .query(
                        "select content_hash, provider, model, dimensions from "
                                + table
                                + " where "
                                + idColumn
                                + " = ?",
                        (rs, rowNum) ->
                                new EmbeddingMetadata(
                                        rs.getString("content_hash"),
                                        rs.getString("provider"),
                                        rs.getString("model"),
                                        rs.getInt("dimensions")),
                        id)
                .stream()
                .findFirst();
    }

    private MatchingConfig mapConfig(ResultSet resultSet, int rowNum) throws SQLException {
        return new MatchingConfig(
                resultSet.getLong("version"),
                resultSet.getBigDecimal("skills_weight"),
                resultSet.getBigDecimal("experience_weight"),
                resultSet.getBigDecimal("education_weight"),
                resultSet.getBigDecimal("strong_threshold"),
                resultSet.getBigDecimal("potential_threshold"));
    }

    private StoredMatchResult mapStoredResult(ResultSet resultSet, int rowNum) throws SQLException {
        return new StoredMatchResult(
                resultSet.getLong("application_id"),
                resultSet.getLong("candidate_id"),
                resultSet.getString("candidate_full_name"),
                resultSet.getBigDecimal("overall_score"),
                resultSet.getBigDecimal("skills_score"),
                resultSet.getBigDecimal("experience_score"),
                resultSet.getBigDecimal("education_score"),
                MatchCategory.valueOf(resultSet.getString("match_category")),
                resultSet.getString("matched_skills"),
                resultSet.getString("missing_skills"),
                resultSet.getString("explanation"),
                resultSet.getTimestamp("calculated_at").toInstant());
    }

    private String toVectorLiteral(List<Float> values) {
        StringBuilder literal = new StringBuilder("[");
        for (int index = 0; index < values.size(); index++) {
            Float value = values.get(index);
            if (value == null || !Float.isFinite(value)) {
                throw new IllegalArgumentException("Embedding contains an invalid value");
            }
            if (index > 0) {
                literal.append(',');
            }
            literal.append(value);
        }
        return literal.append(']').toString();
    }

    public record MatchingConfig(
            Long version,
            BigDecimal skillsWeight,
            BigDecimal experienceWeight,
            BigDecimal educationWeight,
            BigDecimal strongThreshold,
            BigDecimal potentialThreshold) {}

    public record EmbeddingMetadata(
            String contentHash, String provider, String model, int dimensions) {}

    public record MatchResult(
            Long applicationId,
            BigDecimal overallScore,
            BigDecimal skillsScore,
            BigDecimal experienceScore,
            BigDecimal educationScore,
            MatchCategory matchCategory,
            String matchedSkillsJson,
            String missingSkillsJson,
            String explanationJson,
            String sourceHash,
            Long configVersion,
            Instant calculatedAt) {}

    public record StoredMatchResult(
            Long applicationId,
            Long candidateId,
            String candidateFullName,
            BigDecimal overallScore,
            BigDecimal skillsScore,
            BigDecimal experienceScore,
            BigDecimal educationScore,
            MatchCategory matchCategory,
            String matchedSkillsJson,
            String missingSkillsJson,
            String explanationJson,
            Instant calculatedAt) {}
}
