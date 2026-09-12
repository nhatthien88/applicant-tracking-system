package com.tnt.hire_vn.security.auth.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.tnt.hire_vn.security.auth.dto.LoginRequest;
import com.tnt.hire_vn.security.auth.dto.RegisterRequest;
import com.tnt.hire_vn.support.AbstractPostgresIntegrationTest;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.entity.UserProfile;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserProfileRepository;
import com.tnt.hire_vn.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.json.JsonMapper;

class AuthApiIntegrationTest extends AbstractPostgresIntegrationTest {

    private static final String REGISTER_PATH = "/api/v1/auth/register";
    private static final String LOGIN_PATH = "/api/v1/auth/login";
    private static final String PASSWORD = "Password123!";
    private static final String WRONG_PASSWORD = "WrongPassword123!";

    @Autowired private MockMvc mockMvc;

    @Autowired private JsonMapper jsonMapper;

    @Autowired private UserRepository userRepository;

    @Autowired private UserProfileRepository userProfileRepository;

    @Autowired private PasswordEncoder passwordEncoder;

    @BeforeEach
    void cleanDatabase() {
        cleanTestDatabase();
    }

    @Test
    void register_withValidRequest_shouldCreateCandidateAndProfile() throws Exception {
        String email = "candidate.register@example.com";

        ResultActions registration =
                registerCandidate(email)
                        .andExpect(status().isCreated())
                        .andExpect(jsonPath("$.accessToken").isNotEmpty())
                        .andExpect(jsonPath("$.userId").isNumber())
                        .andExpect(jsonPath("$.role").value("CANDIDATE"))
                        .andExpect(jsonPath("$.tokenType").value("Bearer"))
                        .andExpect(jsonPath("$.expiresIn").isNumber());

        User user = userRepository.findByEmail(email).orElseThrow();

        registration.andExpect(jsonPath("$.userId").value(user.getId()));
        assertEquals(UserRole.CANDIDATE, user.getRole());
        assertTrue(user.isActive());
        assertTrue(passwordEncoder.matches(PASSWORD, user.getPasswordHash()));

        UserProfile profile = userProfileRepository.findByUser_Id(user.getId()).orElseThrow();

        assertEquals("Candidate Test", profile.getFullName());
    }

    @Test
    void register_withDuplicateEmail_shouldReturnConflict() throws Exception {
        String email = "candidate.duplicate@example.com";

        registerCandidate(email).andExpect(status().isCreated());

        registerCandidate(email)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.error.code").value("CONFLICT"))
                .andExpect(jsonPath("$.error.message").value("Email already exists: " + email))
                .andExpect(jsonPath("$.path").value(REGISTER_PATH));

        assertEquals(1, userRepository.count());
        assertEquals(1, userProfileRepository.count());
    }

    @Test
    void register_withInvalidRequest_shouldReturnBadRequest() throws Exception {
        RegisterRequest request = new RegisterRequest("", "invalid-email", "short");

        mockMvc.perform(
                        post(REGISTER_PATH)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(jsonMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.error.message").isNotEmpty())
                .andExpect(jsonPath("$.path").value(REGISTER_PATH));

        assertEquals(0, userRepository.count());
        assertEquals(0, userProfileRepository.count());
    }

    @Test
    void login_withValidCredentials_shouldReturnAccessToken() throws Exception {
        String email = "candidate.login@example.com";

        registerCandidate(email).andExpect(status().isCreated());

        User user = userRepository.findByEmail(email).orElseThrow();

        login(email, PASSWORD)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.userId").value(user.getId()))
                .andExpect(jsonPath("$.role").value("CANDIDATE"))
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.expiresIn").isNumber());
    }

    @Test
    void login_withInvalidPassword_shouldReturnUnauthorized() throws Exception {
        String email = "candidate.invalid-login@example.com";

        registerCandidate(email).andExpect(status().isCreated());

        login(email, WRONG_PASSWORD)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.error.code").value("AUTHENTICATION_FAILED"))
                .andExpect(jsonPath("$.error.message").value("Invalid email or password"))
                .andExpect(jsonPath("$.path").value(LOGIN_PATH));
    }

    @Test
    void login_afterFiveFailedAttempts_shouldReturnTooManyRequests() throws Exception {
        String email = "candidate.rate-limit@example.com";

        registerCandidate(email).andExpect(status().isCreated());

        for (int attempt = 0; attempt < 5; attempt++) {
            login(email, WRONG_PASSWORD).andExpect(status().isUnauthorized());
        }

        login(email, WRONG_PASSWORD)
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.status").value(429))
                .andExpect(jsonPath("$.error.code").value("RATE_LIMITED"))
                .andExpect(
                        jsonPath("$.error.message")
                                .value("Too many failed login attempts. Try again in one minute."))
                .andExpect(jsonPath("$.path").value(LOGIN_PATH));
    }

    private ResultActions registerCandidate(String email) throws Exception {
        RegisterRequest request = new RegisterRequest("Candidate Test", email, PASSWORD);

        return mockMvc.perform(
                post(REGISTER_PATH)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonMapper.writeValueAsString(request)));
    }

    private ResultActions login(String email, String password) throws Exception {
        LoginRequest request = new LoginRequest(email, password);

        return mockMvc.perform(
                post(LOGIN_PATH)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonMapper.writeValueAsString(request)));
    }
}
