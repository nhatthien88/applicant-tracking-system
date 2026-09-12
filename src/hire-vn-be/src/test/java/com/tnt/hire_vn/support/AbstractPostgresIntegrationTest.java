package com.tnt.hire_vn.support;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.postgresql.PostgreSQLContainer;

@SpringBootTest
@AutoConfigureMockMvc
public abstract class AbstractPostgresIntegrationTest {

    protected static final PostgreSQLContainer POSTGRES;

    @Autowired protected JdbcTemplate jdbcTemplate;

    protected void cleanTestDatabase() {
        try {
            jdbcTemplate.execute("ALTER TABLE audit_logs DISABLE TRIGGER USER");
            jdbcTemplate.execute("ALTER TABLE application_status_histories DISABLE TRIGGER USER");
            jdbcTemplate.execute("TRUNCATE TABLE users RESTART IDENTITY CASCADE");
        } finally {
            jdbcTemplate.execute("ALTER TABLE application_status_histories ENABLE TRIGGER USER");
            jdbcTemplate.execute("ALTER TABLE audit_logs ENABLE TRIGGER USER");
        }
    }

    static {
        POSTGRES =
                new PostgreSQLContainer("pgvector/pgvector:pg16")
                        .withDatabaseName("hire_vn_test")
                        .withUsername("test_user")
                        .withPassword("test_password");

        POSTGRES.start();
    }

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("DB_URL", POSTGRES::getJdbcUrl);
        registry.add("DB_USERNAME", POSTGRES::getUsername);
        registry.add("DB_PASSWORD", POSTGRES::getPassword);

        registry.add("JWT_SECRET", () -> "MDEyMzQ1Njc4OTAxMjM0NTY3ODkwMTIzNDU2Nzg5MDE=");
        registry.add("CORS_ALLOWED_ORIGINS", () -> "http://localhost:3000");

        registry.add("STORAGE_BUCKET", () -> "hire-vn-test");
        registry.add("STORAGE_ENDPOINT", () -> "http://localhost:9000");
        registry.add("STORAGE_ACCESS_KEY", () -> "test-access-key");
        registry.add("STORAGE_SECRET_KEY", () -> "test-secret-key");

        registry.add("GEMINI_API_KEY", () -> "test-api-key");
        registry.add("GEMINI_MODEL", () -> "test-model");
        registry.add("GEMINI_BASE_URL", () -> "http://localhost:9999");

        registry.add("resume-parsing.worker.enabled", () -> "false");
    }
}
