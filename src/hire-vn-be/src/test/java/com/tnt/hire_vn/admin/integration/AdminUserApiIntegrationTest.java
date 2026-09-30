package com.tnt.hire_vn.admin.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.tnt.hire_vn.common.audit.entity.AuditLog;
import com.tnt.hire_vn.common.audit.enums.AuditAction;
import com.tnt.hire_vn.common.audit.enums.AuditEntityType;
import com.tnt.hire_vn.common.audit.repository.AuditLogRepository;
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

class AdminUserApiIntegrationTest extends AbstractPostgresIntegrationTest {

    private static final String USERS_PATH = "/api/v1/admin/users";
    private static final String PASSWORD = "Password123!";

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private UserProfileRepository userProfileRepository;
    @Autowired private AuditLogRepository auditLogRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JwtService jwtService;

    @BeforeEach
    void cleanDatabase() {
        cleanTestDatabase();
    }

    @Test
    void getUsers_withAdminToken_shouldAuditPiiAccessWithoutStoringPii() throws Exception {
        User admin = createUser("admin.users@example.com", "Demo Admin", UserRole.ADMIN);
        createUser("candidate.users@example.com", "Demo Candidate", UserRole.CANDIDATE);

        mockMvc.perform(
                        get(USERS_PATH)
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(admin))
                                .param("page", "0")
                                .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(2))
                .andExpect(jsonPath("$.data[0].email").isNotEmpty())
                .andExpect(jsonPath("$.data[0].fullName").isNotEmpty());

        AuditLog auditLog = auditLogRepository.findAll().getFirst();
        assertEquals(AuditAction.ADMIN_USERS_VIEWED, auditLog.getAction());
        assertEquals(AuditEntityType.USER, auditLog.getEntityType());
        assertEquals(admin.getId(), auditLog.getActor().getId());
        assertEquals(2, auditLog.getMetadata().path("returnedUserCount").asInt());
        assertFalse(auditLog.getMetadata().toString().contains("@example.com"));
        assertFalse(auditLog.getMetadata().toString().contains("Demo"));
    }

    @Test
    void createStaffUser_withAdminToken_shouldAuditSensitiveAccountCreation() throws Exception {
        User admin = createUser("admin.create@example.com", "Demo Admin", UserRole.ADMIN);

        mockMvc.perform(
                        post(USERS_PATH)
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(admin))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                                        {
                                          "fullName": "Demo HR",
                                          "email": "demo.hr@example.com",
                                          "password": "Password123!",
                                          "role": "HR"
                                        }
                                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("demo.hr@example.com"));

        AuditLog auditLog = auditLogRepository.findAll().getFirst();
        assertEquals(AuditAction.STAFF_USER_CREATED, auditLog.getAction());
        assertEquals(AuditEntityType.USER, auditLog.getEntityType());
        assertEquals(admin.getId(), auditLog.getActor().getId());
        assertEquals("{}", auditLog.getMetadata().toString());
    }

    @Test
    void createStaffUser_withDuplicateEmail_shouldReturnExistingConflictContract()
            throws Exception {
        User admin = createUser("admin.duplicate@example.com", "Demo Admin", UserRole.ADMIN);
        String duplicateEmail = "duplicate.staff@example.com";

        createStaffUser(admin, duplicateEmail).andExpect(status().isCreated());

        createStaffUser(admin, duplicateEmail)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.error.code").value("CONFLICT"))
                .andExpect(
                        jsonPath("$.error.message")
                                .value("Email already exists: " + duplicateEmail));

        assertEquals(2, userRepository.count());
    }

    private org.springframework.test.web.servlet.ResultActions createStaffUser(
            User admin, String email) throws Exception {
        return mockMvc.perform(
                post(USERS_PATH)
                        .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(admin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(
                                """
                                {
                                  "fullName": "Demo HR",
                                  "email": "%s",
                                  "password": "Password123!",
                                  "role": "HR"
                                }
                                """
                                        .formatted(email)));
    }

    private User createUser(String email, String fullName, UserRole role) {
        User user =
                userRepository.save(
                        User.builder()
                                .email(email)
                                .passwordHash(passwordEncoder.encode(PASSWORD))
                                .role(role)
                                .isActive(true)
                                .build());
        userProfileRepository.save(UserProfile.builder().user(user).fullName(fullName).build());
        return user;
    }

    private String bearerTokenFor(User user) {
        return "Bearer " + jwtService.generateAccessToken(new CustomUserDetails(user));
    }
}
