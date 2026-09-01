package com.tnt.hire_vn.security.auth.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.tnt.hire_vn.common.exception.TooManyRequestsException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class LoginRateLimitServiceTest {

    private static final String EMAIL = "candidate@example.com";
    private static final Instant INITIAL_TIME = Instant.parse("2026-09-01T10:00:00Z");

    private MutableClock clock;
    private LoginRateLimitService loginRateLimitService;

    @BeforeEach
    void setUp() {
        clock = new MutableClock(INITIAL_TIME, ZoneOffset.UTC);
        loginRateLimitService = new LoginRateLimitService(clock);
    }

    private void recordFiveFailures() {
        loginRateLimitService.recordFailure(EMAIL);
        loginRateLimitService.recordFailure(EMAIL);
        loginRateLimitService.recordFailure(EMAIL);
        loginRateLimitService.recordFailure(EMAIL);
        loginRateLimitService.recordFailure(EMAIL);
    }

    @Test
    void checkAllowed_withoutFailedAttempts_shouldAllowLogin() {
        // Act and Assert
        assertDoesNotThrow(() -> loginRateLimitService.checkAllowed(EMAIL));
    }

    @Test
    void checkAllowed_afterFiveFailedAttempts_shouldThrowTooManyRequestsException() {
        // Arrange
        recordFiveFailures();

        // Act
        TooManyRequestsException exception =
                assertThrows(
                        TooManyRequestsException.class,
                        () -> loginRateLimitService.checkAllowed(EMAIL));

        // Assert
        assertEquals(
                "Too many failed login attempts. Try again in one minute.", exception.getMessage());
    }

    @Test
    void reset_afterFiveFailedAttempts_shouldAllowLoginAgain() {
        // Arrange
        recordFiveFailures();

        // Act
        loginRateLimitService.reset(" Candidate@Example.com ");

        // Assert
        assertDoesNotThrow(() -> loginRateLimitService.checkAllowed(EMAIL));
    }

    @Test
    void checkAllowed_afterWindowExpires_shouldAllowLoginAgain() {
        // Arrange
        recordFiveFailures();
        clock.advance(Duration.ofMinutes(1));

        // Act and Assert
        assertDoesNotThrow(() -> loginRateLimitService.checkAllowed(EMAIL));
    }

    private static final class MutableClock extends Clock {
        private Instant instant;
        private final ZoneId zoneId;

        private MutableClock(Instant instant, ZoneId zoneId) {
            this.instant = instant;
            this.zoneId = zoneId;
        }

        @Override
        public ZoneId getZone() {
            return zoneId;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return new MutableClock(instant, zone);
        }

        @Override
        public Instant instant() {
            return instant;
        }

        private void advance(Duration duration) {
            instant = instant.plus(duration);
        }
    }
}
