CREATE EXTENSION IF NOT EXISTS vector;


CREATE TABLE job_matching_configs
(
    job_id              BIGINT         NOT NULL,
    skills_weight       NUMERIC(5, 2)  NOT NULL DEFAULT 50.00,
    experience_weight   NUMERIC(5, 2)  NOT NULL DEFAULT 35.00,
    education_weight    NUMERIC(5, 2)  NOT NULL DEFAULT 15.00,
    strong_threshold    NUMERIC(5, 2)  NOT NULL DEFAULT 70.00,
    potential_threshold NUMERIC(5, 2)  NOT NULL DEFAULT 50.00,
    version             BIGINT         NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_job_matching_configs PRIMARY KEY (job_id),
    CONSTRAINT fk_job_matching_configs_on_job
        FOREIGN KEY (job_id) REFERENCES jobs (id) ON DELETE CASCADE,
    CONSTRAINT ck_job_matching_configs_weights
        CHECK (skills_weight >= 0 AND experience_weight >= 0 AND education_weight >= 0
            AND skills_weight + experience_weight + education_weight = 100.00),
    CONSTRAINT ck_job_matching_configs_thresholds
        CHECK (strong_threshold >= potential_threshold
            AND potential_threshold >= 0 AND strong_threshold <= 100)
);


CREATE TABLE job_embeddings
(
    job_id         BIGINT       NOT NULL,
    content_hash   VARCHAR(64)  NOT NULL,
    provider       VARCHAR(50)  NOT NULL,
    model          VARCHAR(100) NOT NULL,
    dimensions     INTEGER      NOT NULL,
    embedding      vector(768) NOT NULL,
    embedded_at    TIMESTAMPTZ  NOT NULL,

    CONSTRAINT pk_job_embeddings PRIMARY KEY (job_id),
    CONSTRAINT fk_job_embeddings_on_job
        FOREIGN KEY (job_id) REFERENCES jobs (id) ON DELETE CASCADE,
    CONSTRAINT ck_job_embeddings_dimensions CHECK (dimensions = 768)
);


CREATE TABLE parsed_resume_embeddings
(
    parsed_resume_id BIGINT       NOT NULL,
    content_hash     VARCHAR(64)  NOT NULL,
    provider         VARCHAR(50)  NOT NULL,
    model            VARCHAR(100) NOT NULL,
    dimensions       INTEGER      NOT NULL,
    embedding        vector(768) NOT NULL,
    embedded_at      TIMESTAMPTZ  NOT NULL,

    CONSTRAINT pk_parsed_resume_embeddings PRIMARY KEY (parsed_resume_id),
    CONSTRAINT fk_parsed_resume_embeddings_on_parsed_resume
        FOREIGN KEY (parsed_resume_id) REFERENCES parsed_resumes (id) ON DELETE CASCADE,
    CONSTRAINT ck_parsed_resume_embeddings_dimensions CHECK (dimensions = 768)
);


CREATE TABLE application_match_results
(
    application_id   BIGINT        NOT NULL,
    overall_score    NUMERIC(5, 2) NOT NULL,
    skills_score     NUMERIC(5, 2) NOT NULL,
    experience_score NUMERIC(5, 2) NOT NULL,
    education_score  NUMERIC(5, 2) NOT NULL,
    match_category   VARCHAR(20)   NOT NULL,
    matched_skills   JSONB         NOT NULL DEFAULT '[]'::jsonb,
    missing_skills   JSONB         NOT NULL DEFAULT '[]'::jsonb,
    explanation      JSONB         NOT NULL,
    source_hash      VARCHAR(64)   NOT NULL,
    config_version   BIGINT        NOT NULL,
    calculated_at    TIMESTAMPTZ   NOT NULL,
    created_at       TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_application_match_results PRIMARY KEY (application_id),
    CONSTRAINT fk_application_match_results_on_application
        FOREIGN KEY (application_id) REFERENCES applications (id) ON DELETE CASCADE,
    CONSTRAINT ck_application_match_results_scores
        CHECK (overall_score BETWEEN 0 AND 100
            AND skills_score BETWEEN 0 AND 100
            AND experience_score BETWEEN 0 AND 100
            AND education_score BETWEEN 0 AND 100),
    CONSTRAINT ck_application_match_results_category
        CHECK (match_category IN ('STRONG_MATCH', 'POTENTIAL_MATCH', 'LOW_MATCH')),
    CONSTRAINT ck_application_match_results_matched_skills_type
        CHECK (jsonb_typeof(matched_skills) = 'array'),
    CONSTRAINT ck_application_match_results_missing_skills_type
        CHECK (jsonb_typeof(missing_skills) = 'array'),
    CONSTRAINT ck_application_match_results_explanation_type
        CHECK (jsonb_typeof(explanation) = 'object')
);

CREATE INDEX idx_application_match_results_score
    ON application_match_results (overall_score DESC, application_id ASC);

CREATE INDEX idx_job_embeddings_embedding_hnsw
    ON job_embeddings USING hnsw (embedding vector_cosine_ops);

CREATE INDEX idx_parsed_resume_embeddings_embedding_hnsw
    ON parsed_resume_embeddings USING hnsw (embedding vector_cosine_ops);
