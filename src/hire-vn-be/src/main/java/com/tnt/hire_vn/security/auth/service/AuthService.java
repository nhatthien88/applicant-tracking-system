package com.tnt.hire_vn.security.auth.service;

import com.tnt.hire_vn.common.exception.ConflictException;
import com.tnt.hire_vn.common.exception.TooManyRequestsException;
import com.tnt.hire_vn.common.persistence.UniqueConstraintViolationDetector;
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
import jakarta.transaction.Transactional;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthService {
    private static final Set<String> USER_EMAIL_CONSTRAINTS = Set.of("uc_users_email");

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final JwtProperties jwtProperties;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserProfileRepository userProfileRepository;
    private final LoginRateLimitService loginRateLimitService;

    /**
     * Authenticates a user by email and password and issues an access token.
     *
     * @param request login credentials
     * @return authentication response with bearer token and expiration
     * @throws TooManyRequestsException when failed login attempts reach the limit
     * @throws AuthenticationException when the submitted credentials are invalid
     */
    public AuthResponse login(LoginRequest request) {
        loginRateLimitService.checkAllowed(request.email());

        try {
            Authentication authentication =
                    authenticationManager.authenticate(
                            UsernamePasswordAuthenticationToken.unauthenticated(
                                    request.email(), request.password()));

            loginRateLimitService.reset(request.email());

            CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
            String accessToken = jwtService.generateAccessToken(userDetails);

            return AuthResponse.of(
                    userDetails.getUserId(),
                    userDetails.getRole(),
                    accessToken,
                    jwtProperties.tokenExpiration());
        } catch (AuthenticationException exception) {
            loginRateLimitService.recordFailure(request.email());
            throw exception;
        }
    }

    /**
     * Registers a candidate account and creates its profile.
     *
     * @param request candidate registration data
     * @return authentication response with bearer token and expiration
     * @throws ConflictException when the email is already used
     */
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new ConflictException("Email already exists: " + normalizedEmail);
        }
        User user =
                User.builder()
                        .email(normalizedEmail)
                        .passwordHash(passwordEncoder.encode(request.password()))
                        .role(UserRole.CANDIDATE)
                        .isActive(true)
                        .build();

        User savedUser = saveUserOrThrowDuplicate(user, normalizedEmail);
        UserProfile userProfile =
                UserProfile.builder().user(savedUser).fullName(request.fullName().trim()).build();

        userProfileRepository.save(userProfile);

        UserDetails userDetails = new CustomUserDetails(savedUser);

        String accessToken = jwtService.generateAccessToken(userDetails);

        return AuthResponse.of(
                savedUser.getId(),
                savedUser.getRole(),
                accessToken,
                jwtProperties.tokenExpiration());
    }

    private User saveUserOrThrowDuplicate(User user, String normalizedEmail) {
        try {
            return userRepository.saveAndFlush(user);
        } catch (org.springframework.dao.DataIntegrityViolationException exception) {
            if (UniqueConstraintViolationDetector.isExpectedUniqueViolation(
                    exception, USER_EMAIL_CONSTRAINTS)) {
                throw new ConflictException("Email already exists: " + normalizedEmail);
            }
            throw exception;
        }
    }
}
