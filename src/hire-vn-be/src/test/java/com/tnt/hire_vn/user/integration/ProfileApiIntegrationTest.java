package com.tnt.hire_vn.user.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.tnt.hire_vn.security.jwt.JwtService;
import com.tnt.hire_vn.security.userdetails.CustomUserDetails;
import com.tnt.hire_vn.support.AbstractPostgresIntegrationTest;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.entity.UserProfile;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserProfileRepository;
import com.tnt.hire_vn.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

class ProfileApiIntegrationTest extends AbstractPostgresIntegrationTest {
    private static final String PROFILE_PATH = "/api/v1/users/me/profile";
    private static final String PASSWORD = "Password123!";

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private UserRepository userRepository;
    @Autowired private UserProfileRepository userProfileRepository;

    @BeforeEach
    void cleanDatabase() {
        cleanTestDatabase();
    }

    @Test
    void updateProfile_withOnlyFullName_shouldPreserveOmittedFieldsInDatabase() throws Exception {
        User user = createCandidateWithCompleteProfile();

        patchProfile(user, "{\"fullName\":\"Updated Name\"}");

        UserProfile profile = reloadProfile(user);
        assertEquals("Updated Name", profile.getFullName());
        assertEquals("0900000001", profile.getPhoneNumber());
        assertEquals("Ho Chi Minh City", profile.getLocation());
        assertEquals("https://example.com/original", profile.getPersonalLink());
    }

    @Test
    void updateProfile_withOnlyPhoneNumber_shouldPreserveOtherFieldsInDatabase() throws Exception {
        User user = createCandidateWithCompleteProfile();

        patchProfile(user, "{\"phoneNumber\":\"0900000002\"}");

        UserProfile profile = reloadProfile(user);
        assertEquals("Original Name", profile.getFullName());
        assertEquals("0900000002", profile.getPhoneNumber());
        assertEquals("Ho Chi Minh City", profile.getLocation());
        assertEquals("https://example.com/original", profile.getPersonalLink());
    }

    @Test
    void updateProfile_withExplicitNull_shouldClearOnlyProvidedFieldInDatabase() throws Exception {
        User user = createCandidateWithCompleteProfile();

        patchProfile(user, "{\"phoneNumber\":null}");

        UserProfile profile = reloadProfile(user);
        assertEquals("Original Name", profile.getFullName());
        assertEquals(null, profile.getPhoneNumber());
        assertEquals("Ho Chi Minh City", profile.getLocation());
        assertEquals("https://example.com/original", profile.getPersonalLink());
    }

    @Test
    void updateProfile_withMultipleFields_shouldUpdateOnlyProvidedFieldsInDatabase()
            throws Exception {
        User user = createCandidateWithCompleteProfile();

        patchProfile(
                user, "{\"location\":\"Da Nang\",\"personalLink\":\"https://example.com/new\"}");

        UserProfile profile = reloadProfile(user);
        assertEquals("Original Name", profile.getFullName());
        assertEquals("0900000001", profile.getPhoneNumber());
        assertEquals("Da Nang", profile.getLocation());
        assertEquals("https://example.com/new", profile.getPersonalLink());
    }

    @Test
    void updateProfile_withEmptyPatch_shouldPreserveAllFieldsInDatabase() throws Exception {
        User user = createCandidateWithCompleteProfile();

        patchProfile(user, "{}");

        UserProfile profile = reloadProfile(user);
        assertEquals("Original Name", profile.getFullName());
        assertEquals("0900000001", profile.getPhoneNumber());
        assertEquals("Ho Chi Minh City", profile.getLocation());
        assertEquals("https://example.com/original", profile.getPersonalLink());
    }

    private void patchProfile(User user, String requestBody) throws Exception {
        mockMvc.perform(
                        patch(PROFILE_PATH)
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(user))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(requestBody))
                .andExpect(status().isOk());
    }

    private User createCandidateWithCompleteProfile() {
        User user =
                userRepository.save(
                        User.builder()
                                .email("candidate.profile@example.com")
                                .passwordHash(passwordEncoder.encode(PASSWORD))
                                .role(UserRole.CANDIDATE)
                                .isActive(true)
                                .build());
        userProfileRepository.save(
                UserProfile.builder()
                        .user(user)
                        .fullName("Original Name")
                        .phoneNumber("0900000001")
                        .location("Ho Chi Minh City")
                        .personalLink("https://example.com/original")
                        .build());
        return user;
    }

    private UserProfile reloadProfile(User user) {
        return userProfileRepository.findByUser_Id(user.getId()).orElseThrow();
    }

    private String bearerTokenFor(User user) {
        return "Bearer " + jwtService.generateAccessToken(new CustomUserDetails(user));
    }
}
