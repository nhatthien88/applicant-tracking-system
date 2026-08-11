# Hire VN Backend

## Overview

This is the Spring Boot backend for Hire VN. It provides authentication, role-based access control, admin user management, job management, and resume upload APIs.

## Environment Setup

Create the backend environment file from the example:

```bash
cp .env.example .env
```

Open src/hire-vn-be/.env and update these values:

```bash
DB_URL=jdbc:postgresql://localhost:5433/hire_vn
DB_USERNAME=hire_vn
DB_PASSWORD=hire_vn_password

JWT_SECRET=change_me_base64_256bit_secret
TOKEN_EXPIRATION=900000

ADMIN_BOOTSTRAP_ENABLED=false
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change_me
ADMIN_FULL_NAME=Admin

STORAGE_BUCKET=your_bucket
STORAGE_REGION=auto
STORAGE_ENDPOINT=https://your_account_id.r2.cloudflarestorage.com
STORAGE_ACCESS_KEY=your_access_key
STORAGE_SECRET_KEY=your_secret_key
```

## Run The Backend

From this folder:

```bash
mvn spring-boot:run
```

The backend runs at:

```bash
http://localhost:8080
```

## Run Tests

```bash
mvn test
```

## Admin Bootstrap

Admin bootstrap is disabled by default:

```bash
ADMIN_BOOTSTRAP_ENABLED=false
```

Set it to **`true`** only when you need to create the first admin account from environment variables.
