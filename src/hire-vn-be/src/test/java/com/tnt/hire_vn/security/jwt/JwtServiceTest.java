package com.tnt.hire_vn.security.jwt;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.userdetails.UserDetails;

class JwtServiceTest {

    private static final String TEST_JWT_SECRET = "MDEyMzQ1Njc4OTAxMjM0NTY3ODkwMTIzNDU2Nzg5MDE=";
    private static final long TOKEN_EXPIRATION_MILLIS = 3_600_000L;
    private static final String CANDIDATE_EMAIL = "candidate@example.com";
    private static final String OTHER_EMAIL = "other@example.com";
    private static final Instant NOW = Instant.parse("2026-09-06T09:00:00Z");

    private JwtService jwtService;

    private UserDetails createUserDetails(String email, boolean isActive) {
        UserDetails userDetails = mock(UserDetails.class);
        when(userDetails.getUsername()).thenReturn(email);
        when(userDetails.isEnabled()).thenReturn(isActive);
        return userDetails;
    }

    @BeforeEach
    void setUp() {
        JwtProperties jwtProperties = new JwtProperties(TEST_JWT_SECRET, TOKEN_EXPIRATION_MILLIS);
        jwtService = new JwtService(jwtProperties, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    void generateAccessToken_forActiveUser_shouldExtractUsernameAndBeValid() {
        // Arrange
        UserDetails activeUser = createUserDetails(CANDIDATE_EMAIL, true);
        when(activeUser.getUsername()).thenReturn(CANDIDATE_EMAIL);
        when(activeUser.isEnabled()).thenReturn(true);

        // Act
        String token = jwtService.generateAccessToken(activeUser);

        // Assert
        assertEquals(CANDIDATE_EMAIL, jwtService.extractUsername(token));
        assertTrue(jwtService.isTokenValid(token, activeUser));
    }

    @Test
    void isTokenValid_withDifferentUserShouldReturnFalse() {
        // Arrange
        UserDetails tokenOwner = createUserDetails(CANDIDATE_EMAIL, true);
        UserDetails otherUser = createUserDetails(OTHER_EMAIL, true);
        String token = jwtService.generateAccessToken(tokenOwner);

        // Act
        boolean result = jwtService.isTokenValid(token, otherUser);

        // Assert
        assertFalse(result);
    }

    @Test
    void isTokenValid_withInactiveUserShouldReturnFalse() {
        // Arrange
        UserDetails activeTokenOwner = createUserDetails(CANDIDATE_EMAIL, true);
        UserDetails inactiveUser = createUserDetails(CANDIDATE_EMAIL, false);
        String token = jwtService.generateAccessToken(activeTokenOwner);

        // Act
        boolean result = jwtService.isTokenValid(token, inactiveUser);

        // Assert
        assertFalse(result);
    }
}
