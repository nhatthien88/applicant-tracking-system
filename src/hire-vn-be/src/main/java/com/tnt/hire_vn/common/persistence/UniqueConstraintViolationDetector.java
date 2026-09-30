package com.tnt.hire_vn.common.persistence;

import java.util.Set;
import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;

/** Identifies expected PostgreSQL unique-constraint violations without masking other DB errors. */
public final class UniqueConstraintViolationDetector {
    private static final String POSTGRES_UNIQUE_VIOLATION_SQL_STATE = "23505";

    private UniqueConstraintViolationDetector() {}

    public static boolean isExpectedUniqueViolation(
            DataIntegrityViolationException exception, Set<String> expectedConstraintNames) {
        Throwable current = exception;
        while (current != null) {
            if (current instanceof ConstraintViolationException constraintViolationException) {
                return POSTGRES_UNIQUE_VIOLATION_SQL_STATE.equals(
                                constraintViolationException.getSQLState())
                        && expectedConstraintNames.contains(
                                constraintViolationException.getConstraintName());
            }
            current = current.getCause();
        }
        return false;
    }
}
