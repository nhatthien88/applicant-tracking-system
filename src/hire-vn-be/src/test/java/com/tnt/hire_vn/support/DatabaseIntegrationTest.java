package com.tnt.hire_vn.support;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

class DatabaseIntegrationTest extends AbstractPostgresIntegrationTest {

    @Autowired protected JdbcTemplate jdbcTemplate;

    @Test
    void database_shouldBeAvailable() {
        Integer result = jdbcTemplate.queryForObject("SELECT 1", Integer.class);

        assertEquals(1, result);
    }
}
