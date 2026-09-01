package com.tnt.hire_vn.security.auth.service;

import com.tnt.hire_vn.common.exception.TooManyRequestsException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Service;

@Service
public class LoginRateLimitService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final Duration WINDOW_DURATION = Duration.ofMinutes(1);

    private final Clock clock;
    private final Map<String, AttemptWindow> failedAttemptsByEmail = new ConcurrentHashMap<>();

    public LoginRateLimitService(Clock clock) {
        this.clock = clock;
    }

    /**
     * Checks whether an email may make another login attempt.
     *
     * @param email email submitted to the login endpoint
     * @throws TooManyRequestsException when failed attempts reach the configured limit
     */
    public void checkAllowed(String email) {
        String normalizedEmail = normalizeEmail(email);
        AttemptWindow attemptWindow = failedAttemptsByEmail.get(normalizedEmail);

        if (attemptWindow == null) {
            return;
        }

        Instant now = clock.instant();
        if (!now.isBefore(attemptWindow.startedAt().plus(WINDOW_DURATION))) {
            failedAttemptsByEmail.remove(normalizedEmail, attemptWindow);
            return;
        }

        if (attemptWindow.failedAttempts() >= MAX_FAILED_ATTEMPTS) {
            throw new TooManyRequestsException(
                    "Too many failed login attempts. Try again in one minute.");
        }
    }

    /**
     * Records one failed login attempt for an email.
     *
     * @param email email submitted to the login endpoint
     */
    public void recordFailure(String email) {
        String normalizedEmail = normalizeEmail(email);
        Instant now = clock.instant();

        failedAttemptsByEmail.compute(
                normalizedEmail,
                (ignored, attemptWindow) -> {
                    if (attemptWindow == null
                            || !now.isBefore(attemptWindow.startedAt().plus(WINDOW_DURATION))) {
                        return new AttemptWindow(now, 1);
                    }

                    // SE-11: Failed login attempts are limited within a fixed time window.
                    return new AttemptWindow(
                            attemptWindow.startedAt(), attemptWindow.failedAttempts() + 1);
                });
    }

    /**
     * Clears failed login attempts after a successful login.
     *
     * @param email email that completed login successfully
     */
    public void reset(String email) {
        failedAttemptsByEmail.remove(normalizeEmail(email));
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private record AttemptWindow(Instant startedAt, int failedAttempts) {}
}
