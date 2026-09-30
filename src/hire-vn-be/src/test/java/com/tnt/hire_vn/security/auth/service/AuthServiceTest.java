package com.tnt.hire_vn.security.auth.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.tnt.hire_vn.common.exception.ConflictException;
import com.tnt.hire_vn.security.auth.dto.AuthResponse;
import com.tnt.hire_vn.security.auth.dto.LoginRequest;
import com.tnt.hire_vn.security.auth.dto.RegisterRequest;
import com.tnt.hire_vn.security.jwt.JwtProperties;
import com.tnt.hire_vn.security.jwt.JwtService;
import com.tnt.hire_vn.security.userdetails.CustomUserDetails;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.entity.UserProfile;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserProfileRepository;
import com.tnt.hire_vn.user.repository.UserRepository;
import java.sql.SQLException;
import org.hibernate.exception.ConstraintViolationException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock private AuthenticationManager authenticationManager;
    @Mock private JwtService jwtService;
    @Mock private JwtProperties jwtProperties;
    @Mock private UserRepository userRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private UserProfileRepository userProfileRepository;
    @Mock private LoginRateLimitService loginRateLimitService;

    @InjectMocks private AuthService authService;

    private static final Long CANDIDATE_ID = 1L;
    private static final String CANDIDATE_EMAIL = "candidate@example.com";
    private static final String REGISTER_FULL_NAME_INPUT = " Test Candidate ";
    private static final String CANDIDATE_FULL_NAME = "Test Candidate";
    private static final String RAW_PASSWORD = "test-password";
    private static final String ENCODED_PASSWORD = "encoded-password";
    private static final String ACCESS_TOKEN = "access-token";
    private static final long TOKEN_EXPIRATION_MILLIS = 3_600_000L;

    @Test
    void register_withNewEmail_shouldCreateActiveCandidateProfileAndReturnToken() {
        // Arrange
        RegisterRequest request =
                new RegisterRequest(
                        REGISTER_FULL_NAME_INPUT, " Candidate@Example.com ", RAW_PASSWORD);

        when(userRepository.existsByEmail(CANDIDATE_EMAIL)).thenReturn(false);
        when(passwordEncoder.encode(RAW_PASSWORD)).thenReturn(ENCODED_PASSWORD);
        when(userRepository.saveAndFlush(any(User.class)))
                .thenAnswer(
                        invocation -> {
                            User savedUser = invocation.getArgument(0);
                            savedUser.setId(CANDIDATE_ID);
                            return savedUser;
                        });
        when(jwtService.generateAccessToken(any(UserDetails.class))).thenReturn(ACCESS_TOKEN);
        when(jwtProperties.tokenExpiration()).thenReturn(TOKEN_EXPIRATION_MILLIS);

        // Act
        AuthResponse response = authService.register(request);

        // Assert
        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).saveAndFlush(userCaptor.capture());

        User savedUser = userCaptor.getValue();
        assertEquals(CANDIDATE_EMAIL, savedUser.getEmail());
        assertEquals(ENCODED_PASSWORD, savedUser.getPasswordHash());
        assertEquals(UserRole.CANDIDATE, savedUser.getRole());
        assertTrue(savedUser.isActive());

        ArgumentCaptor<UserProfile> profileCaptor = ArgumentCaptor.forClass(UserProfile.class);
        verify(userProfileRepository).save(profileCaptor.capture());
        assertEquals(savedUser, profileCaptor.getValue().getUser());
        assertEquals(CANDIDATE_FULL_NAME, profileCaptor.getValue().getFullName());

        ArgumentCaptor<UserDetails> userDetailsCaptor = ArgumentCaptor.forClass(UserDetails.class);
        verify(jwtService).generateAccessToken(userDetailsCaptor.capture());
        assertEquals(CANDIDATE_EMAIL, userDetailsCaptor.getValue().getUsername());

        assertEquals(ACCESS_TOKEN, response.accessToken());
        assertEquals(CANDIDATE_ID, response.userId());
        assertEquals(UserRole.CANDIDATE, response.role());
        assertEquals("Bearer", response.tokenType());
        assertEquals(TOKEN_EXPIRATION_MILLIS / 1_000, response.expiresIn());

        verifyNoInteractions(loginRateLimitService);
    }

    @Test
    void register_withExistingEmail_shouldThrowConflictException() {
        // Arrange
        RegisterRequest request =
                new RegisterRequest(
                        REGISTER_FULL_NAME_INPUT, " Candidate@Example.com ", RAW_PASSWORD);

        when(userRepository.existsByEmail(CANDIDATE_EMAIL)).thenReturn(true);

        // Act
        ConflictException exception =
                assertThrows(ConflictException.class, () -> authService.register(request));

        // Assert
        assertEquals("Email already exists: " + CANDIDATE_EMAIL, exception.getMessage());
        verify(userRepository).existsByEmail(CANDIDATE_EMAIL);
        verify(userRepository, never()).saveAndFlush(any(User.class));
        verifyNoInteractions(
                passwordEncoder,
                userProfileRepository,
                jwtService,
                jwtProperties,
                authenticationManager,
                loginRateLimitService);
    }

    @Test
    void register_whenUsersEmailConstraintLosesRace_shouldThrowExistingConflictException() {
        RegisterRequest request =
                new RegisterRequest(
                        REGISTER_FULL_NAME_INPUT, " Candidate@Example.com ", RAW_PASSWORD);
        DataIntegrityViolationException duplicateException =
                uniqueConstraintException("uc_users_email");

        when(userRepository.existsByEmail(CANDIDATE_EMAIL)).thenReturn(false);
        when(passwordEncoder.encode(RAW_PASSWORD)).thenReturn(ENCODED_PASSWORD);
        when(userRepository.saveAndFlush(any(User.class))).thenThrow(duplicateException);

        ConflictException exception =
                assertThrows(ConflictException.class, () -> authService.register(request));

        assertEquals("Email already exists: " + CANDIDATE_EMAIL, exception.getMessage());
        verify(userRepository).saveAndFlush(any(User.class));
        verifyNoInteractions(userProfileRepository, jwtService, jwtProperties);
    }

    @Test
    void register_whenIntegrityFailureIsNotKnownDuplicate_shouldRethrowIt() {
        RegisterRequest request =
                new RegisterRequest(
                        REGISTER_FULL_NAME_INPUT, " Candidate@Example.com ", RAW_PASSWORD);
        DataIntegrityViolationException integrityException =
                uniqueConstraintException("unexpected_unique_constraint");

        when(userRepository.existsByEmail(CANDIDATE_EMAIL)).thenReturn(false);
        when(passwordEncoder.encode(RAW_PASSWORD)).thenReturn(ENCODED_PASSWORD);
        when(userRepository.saveAndFlush(any(User.class))).thenThrow(integrityException);

        DataIntegrityViolationException exception =
                assertThrows(
                        DataIntegrityViolationException.class, () -> authService.register(request));

        assertSame(integrityException, exception);
        verifyNoInteractions(userProfileRepository, jwtService, jwtProperties);
    }

    @Test
    void login_withValidCredentials_shouldAuthenticateAndReturnToken() {
        // Arrange
        LoginRequest request = new LoginRequest(CANDIDATE_EMAIL, RAW_PASSWORD);
        User user =
                User.builder()
                        .email(CANDIDATE_EMAIL)
                        .passwordHash(ENCODED_PASSWORD)
                        .role(UserRole.CANDIDATE)
                        .isActive(true)
                        .build();
        user.setId(CANDIDATE_ID);
        UserDetails userDetails = new CustomUserDetails(user);
        Authentication authentication = org.mockito.Mockito.mock(Authentication.class);

        when(authentication.getPrincipal()).thenReturn(userDetails);
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenReturn(authentication);
        when(jwtService.generateAccessToken(userDetails)).thenReturn(ACCESS_TOKEN);
        when(jwtProperties.tokenExpiration()).thenReturn(TOKEN_EXPIRATION_MILLIS);

        // Act
        AuthResponse response = authService.login(request);

        // Assert
        ArgumentCaptor<UsernamePasswordAuthenticationToken> authenticationCaptor =
                ArgumentCaptor.forClass(UsernamePasswordAuthenticationToken.class);
        verify(authenticationManager).authenticate(authenticationCaptor.capture());

        UsernamePasswordAuthenticationToken authenticationRequest = authenticationCaptor.getValue();
        assertEquals(CANDIDATE_EMAIL, authenticationRequest.getPrincipal());
        assertEquals(RAW_PASSWORD, authenticationRequest.getCredentials());
        assertFalse(authenticationRequest.isAuthenticated());

        verify(jwtService).generateAccessToken(userDetails);
        verify(loginRateLimitService).checkAllowed(CANDIDATE_EMAIL);
        verify(loginRateLimitService).reset(CANDIDATE_EMAIL);
        assertEquals(ACCESS_TOKEN, response.accessToken());
        assertEquals(CANDIDATE_ID, response.userId());
        assertEquals(UserRole.CANDIDATE, response.role());
        assertEquals("Bearer", response.tokenType());
        assertEquals(TOKEN_EXPIRATION_MILLIS / 1_000, response.expiresIn());
    }

    @Test
    void login_withInvalidCredentials_shouldRecordFailureAndRethrowException() {
        // Arrange
        LoginRequest request = new LoginRequest(CANDIDATE_EMAIL, RAW_PASSWORD);
        BadCredentialsException authenticationException =
                new BadCredentialsException("Invalid credentials");

        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenThrow(authenticationException);

        // Act
        BadCredentialsException thrownException =
                assertThrows(BadCredentialsException.class, () -> authService.login(request));

        // Assert
        assertSame(authenticationException, thrownException);
        verify(loginRateLimitService).checkAllowed(CANDIDATE_EMAIL);
        verify(loginRateLimitService).recordFailure(CANDIDATE_EMAIL);
        verify(loginRateLimitService, never()).reset(CANDIDATE_EMAIL);
        verifyNoInteractions(jwtService, jwtProperties);
    }

    private DataIntegrityViolationException uniqueConstraintException(String constraintName) {
        return new DataIntegrityViolationException(
                "duplicate",
                new ConstraintViolationException(
                        "duplicate", new SQLException("duplicate", "23505"), constraintName));
    }
}
