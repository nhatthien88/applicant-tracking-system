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

Open the root .env file and update these values if needed:

```bash
POSTGRES_PORT=5433
POSTGRES_DB=hire_vn
POSTGRES_USER=hire_vn
POSTGRES_PASSWORD=change_me
,...
```

**Note**: Start Docker Desktop before running Docker Compose.

## Run The Project With Docker

Start all development services:

```bash
docker compose -f docker-compose.dev.yml up -d
```

Check the container status:

```bash
docker compose -f docker-compose.dev.yml ps
```

The services are available at:

```bash
Frontend: http://localhost:3000
Backend API: http://localhost:8080
Swagger UI: http://localhost:8080/swagger
OpenAPI JSON: http://localhost:8080/v3/api-docs
Backend health check: http://localhost:8080/actuator/health
PostgreSQL host port: 5433
```

To stop the development environment:

```bash
docker compose -f docker-compose.dev.yml down
```

To rebuild the containers after changing dependencies or Docker configuration:

```bash
docker compose -f docker-compose.dev.yml up -d --build
```

## Default Admin Account

The application can automatically create an administrator account during startup.

Configure the account in the root `.env` file:

```env
ADMIN_BOOTSTRAP_ENABLED=true
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change_me
```

## Run Locally (Without Docker)

Use this option when actively developing the backend or frontend and you need
faster hot-reload than rebuilding Docker containers.

**Note**: Only run PostgreSQL through Docker in this mode. Do not start the
backend/frontend containers at the same time, or you will get port conflicts
on `8080` and `3000`.

```bash
docker compose -f docker-compose.dev.yml up -d postgres
```

### Backend

Go to the backend directory:

```bash
cd src/hire-vn-be
```

Run the backend:

```bash
./mvnw spring-boot:run
```

On Windows:

```bash
mvnw.cmd spring-boot:run
```

The backend runs at:

```text
http://localhost:8080
```

Run backend tests:

```bash
./mvnw test
```

Check code formatting:

```bash
./mvnw spotless:check
```

Apply code formatting:

```bash
./mvnw spotless:apply
```

### Frontend

Go to the frontend directory:

```bash
cd src/hire-vn-fe
```

Install dependencies:

```bash
pnpm install
```

Start the development server:

```bash
pnpm dev
```

The frontend runs at:

```text
http://localhost:3000
```

The frontend uses the backend URL configured by:

```env
NEXT_PUBLIC_API_URL=http://localhost:8080
```
