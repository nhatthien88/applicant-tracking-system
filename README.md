# Hire VN - Applicant Tracking System With Resume Parsing

## Overview

Hire VN is an Applicant Tracking System (ATS) for managing recruitment workflows. The system is designed to support job posting, candidate accounts, resume upload, resume parsing, and future JD matching/ranking features.

The main goal is to reduce manual screening work by extracting structured information from resumes and helping recruiters compare candidates against job descriptions.

## Tech Stack

- Frontend: Next.js, React, TypeScript
- Backend: Spring Boot, Spring Security, JPA/Hibernate
- Database: PostgreSQL
- Database migration: Flyway
- File storage: Cloudflare R2 compatible S3 storage
- Development environment: Docker, Docker Compose
- Formatting: EditorConfig, Spotless Maven Plugin

## Project Structure

```text
docs/                  Project documents and weekly reports
src/hire-vn-be/        Spring Boot backend
src/hire-vn-fe/        Next.js frontend
docker-compose.dev.yml Development Docker Compose file
.env.example           Root environment example for Docker services
```

## Requirements

- JDK 21
- Maven 3.9+
- Docker Desktop
- Node.js 20+

## Environment Setup

Create the root environment file from the example:

```bash
cp .env.example .env
```

Open the root .env file and update these PostgreSQL values if needed:

```bash
POSTGRES_PORT=5433
POSTGRES_DB=hire_vn
POSTGRES_USER=hire_vn
POSTGRES_PASSWORD=change_me
```

**Note**: Start Docker Desktop before running Docker Compose.

Start PostgreSQL with Docker Compose:

```bash
docker compose -f docker-compose.dev.yml up -d
```

Check the container status:

```bash
docker compose -f docker-compose.dev.yml ps
```

## Backend setup and run instructions are available at:

```text
src/hire-vn-be/README.md
```
