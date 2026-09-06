# Hire VN Backend

## Overview

This is the Spring Boot backend for Hire VN. It provides authentication, role-based access control, job and application management, resume parsing/review, and semantic CV-JD matching APIs.

## Semantic matching setup

Semantic matching uses Gemini `gemini-embedding-001` with 768 dimensions and PostgreSQL pgvector. The development database image must be `pgvector/pgvector:pg16` (already configured in `docker-compose.dev.yml`).

Matching input deliberately excludes raw CV text, name, email, and phone number. Use demo/fake CV and JD data when calling the external embedding provider.

Relevant environment values:

```env
GEMINI_EMBEDDING_MODEL=gemini-embedding-001
GEMINI_EMBEDDING_DIMENSIONS=768
GEMINI_EMBEDDING_MAX_INPUT_CHARS=6000
GEMINI_EMBEDDING_MAX_CANDIDATES_PER_RUN=20
```

HR matching endpoints are under `/api/v1/hr/jobs/{jobId}/matches`:

- `GET /config` reads weights and thresholds.
- `PATCH /config` updates weights and thresholds using the returned version.
- `POST /recalculate` rebuilds stale embeddings and result scores for reviewed CVs.
- `GET` returns a score-descending ranked page.

The recalculation endpoint is also the controlled rebuild path: edit/review the CV or edit the job, then invoke it again. Content hashes prevent unchanged CV/JD pairs from being embedded again.

## Application status and decision trail

An application may use the existing `PENDING`, `ACCEPTED`, or `REJECTED` status values. The
status is a human decision: the system does not make an automatic acceptance or rejection.

Before HR or Admin changes a status, the resume's parsed data must be `REVIEWED`. A successful
change creates an append-only status-history record and audit log. Repeating a request with the
current status is idempotent and does not create duplicate records.

HR may manage only applications belonging to its job:

- `PATCH /api/v1/hr/jobs/{jobId}/applications/{applicationId}/status`
- `GET /api/v1/hr/jobs/{jobId}/applications/{applicationId}/status-history`

Admin has the corresponding cross-job endpoints under `/api/v1/admin/applications/{applicationId}`.

## Job lifecycle and application visibility

New jobs start as `DRAFT`. HR may move a job through `DRAFT → OPEN ↔ PAUSED → CLOSED`;
`CLOSED` is terminal. Candidates can list and view only `OPEN` jobs.

HR updates use the version returned by the job API to avoid overwriting a concurrent update:

- `PUT /api/v1/hr/jobs/{jobId}` replaces job content.
- `PATCH /api/v1/hr/jobs/{jobId}/status` changes its status.

Both request bodies require `version`; a stale version returns HTTP `409` and the client should reload.

Candidates can see only their own applications:

- `GET /api/v1/candidate/applications`
- `GET /api/v1/candidate/applications/{applicationId}`

When HR reads an application's list or detail, the backend records an append-only audit event without
copying candidate PII into audit metadata.

## Run The Backend

From this folder:

```bash
mvn spring-boot:run
```

The backend runs at:

```bash
http://localhost:8080
```

Swagger UI:

```bash
http://localhost:8080/swagger
```

OpenAPI JSON:

```bash
http://localhost:8080/v3/api-docs
```

## Run Tests

```bash
mvn test
```
