package com.tnt.hire_vn.matching.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.tnt.hire_vn.common.ai.embedding.EmbeddingClient.EmbeddingResult;
import com.tnt.hire_vn.matching.enums.MatchCategory;
import com.tnt.hire_vn.matching.repository.MatchingDataRepository;
import com.tnt.hire_vn.matching.repository.MatchingDataRepository.MatchResult;
import com.tnt.hire_vn.matching.repository.MatchingDataRepository.StoredMatchResult;
import com.tnt.hire_vn.support.AbstractPostgresIntegrationTest;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collections;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;

class MatchingDataRepositoryIntegrationTest extends AbstractPostgresIntegrationTest {

    @Autowired private MatchingDataRepository matchingDataRepository;

    private Long jobId;
    private Long parsedResumeId;
    private Long applicationId;

    @BeforeEach
    void setUp() {
        cleanTestDatabase();
        Long hrId = insertUser("hr-matching@example.com", "HR");
        Long candidateId = insertUser("candidate-matching@example.com", "CANDIDATE");
        jdbcTemplate.update(
                "insert into user_profiles (user_id, full_name) values (?, ?)",
                candidateId,
                "Demo Candidate");
        jobId =
                jdbcTemplate.queryForObject(
                        """
                        insert into jobs (hr_id, title, description, requirements, job_status)
                        values (?, 'Backend Engineer', 'Build Java APIs', 'Java and PostgreSQL', 'OPEN')
                        returning id
                        """,
                        Long.class,
                        hrId);
        Long resumeId =
                jdbcTemplate.queryForObject(
                        """
                        insert into resumes (candidate_id, file_path, file_name, file_type, file_size)
                        values (?, 'resumes/candidate.pdf', 'candidate.pdf', 'PDF', 100)
                        returning id
                        """,
                        Long.class,
                        candidateId);
        parsedResumeId =
                jdbcTemplate.queryForObject(
                        """
                        insert into parsed_resumes
                            (resume_id, summary, skills, experiences, educations, raw_text, review_status)
                        values (?, 'Java developer', '["Java"]', '[]', '[]', 'private CV text', 'REVIEWED')
                        returning id
                        """,
                        Long.class,
                        resumeId);
        applicationId =
                jdbcTemplate.queryForObject(
                        """
                        insert into applications (candidate_id, job_id, resume_id, status)
                        values (?, ?, ?, 'PENDING') returning id
                        """,
                        Long.class,
                        candidateId,
                        jobId,
                        resumeId);
    }

    @Test
    void matchingStorage_shouldPersistPgvectorEmbeddingsAndRankedResult() {
        MatchingDataRepository.MatchingConfig config =
                matchingDataRepository.getOrCreateConfig(jobId);
        EmbeddingResult embedding =
                new EmbeddingResult(
                        "GEMINI", "gemini-embedding-001", Collections.nCopies(768, 0.1F));
        Instant calculatedAt = Instant.parse("2026-09-04T10:00:00Z");

        matchingDataRepository.upsertJobEmbedding(jobId, "job-hash", embedding, calculatedAt);
        matchingDataRepository.upsertParsedResumeEmbedding(
                parsedResumeId, "resume-hash", embedding, calculatedAt);
        double similarity = matchingDataRepository.getSemanticSimilarity(jobId, parsedResumeId);
        matchingDataRepository.upsertMatchResult(
                new MatchResult(
                        applicationId,
                        BigDecimal.valueOf(90),
                        BigDecimal.valueOf(100),
                        BigDecimal.valueOf(85),
                        BigDecimal.valueOf(85),
                        MatchCategory.STRONG_MATCH,
                        "[\"java\"]",
                        "[]",
                        "{\"scoringVersion\":\"v1\"}",
                        "source-hash",
                        config.version(),
                        calculatedAt));

        Page<StoredMatchResult> results =
                matchingDataRepository.findResultsByJobId(jobId, PageRequest.of(0, 10));

        assertEquals(1.0, similarity, 0.0001);
        assertEquals(
                "job-hash",
                matchingDataRepository.findJobEmbedding(jobId).orElseThrow().contentHash());
        assertEquals(
                "resume-hash",
                matchingDataRepository
                        .findParsedResumeEmbedding(parsedResumeId)
                        .orElseThrow()
                        .contentHash());
        assertEquals(1, results.getTotalElements());
        assertEquals(applicationId, results.getContent().getFirst().applicationId());
        assertEquals("Demo Candidate", results.getContent().getFirst().candidateFullName());
        assertEquals(MatchCategory.STRONG_MATCH, results.getContent().getFirst().matchCategory());
    }

    private Long insertUser(String email, String role) {
        return jdbcTemplate.queryForObject(
                "insert into users (email, password_hash, role) values (?, 'hash', ?) returning id",
                Long.class,
                email,
                role);
    }
}
