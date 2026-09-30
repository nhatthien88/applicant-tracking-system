package com.tnt.hire_vn.admin.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.tnt.hire_vn.admin.dto.CreateStaffUserRequest;
import com.tnt.hire_vn.common.audit.service.AuditLogService;
import com.tnt.hire_vn.common.exception.ConflictException;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserProfileRepository;
import com.tnt.hire_vn.user.repository.UserRepository;
import java.sql.SQLException;
import org.hibernate.exception.ConstraintViolationException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AdminUserServiceTest {
    private static final Long ADMIN_ID = 1L;
    private static final String STAFF_EMAIL = "staff@example.com";

    @Mock private UserRepository userRepository;
    @Mock private UserProfileRepository userProfileRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private AuditLogService auditLogService;

    @InjectMocks private AdminUserService adminUserService;

    @Test
    void createStaffUser_whenUsersEmailConstraintLosesRace_shouldThrowExistingConflictException() {
        CreateStaffUserRequest request =
                new CreateStaffUserRequest(
                        "New HR", " Staff@Example.com ", "Password123!", UserRole.HR);

        when(userRepository.existsByEmail(STAFF_EMAIL)).thenReturn(false);
        when(passwordEncoder.encode("Password123!")).thenReturn("encoded-password");
        when(userRepository.saveAndFlush(any(User.class)))
                .thenThrow(uniqueConstraintException("uc_users_email"));

        ConflictException exception =
                assertThrows(
                        ConflictException.class,
                        () -> adminUserService.createStaffUser(ADMIN_ID, request));

        assertEquals("Email already exists: " + STAFF_EMAIL, exception.getMessage());
        verify(userRepository).saveAndFlush(any(User.class));
        verifyNoInteractions(userProfileRepository, auditLogService);
    }

    private DataIntegrityViolationException uniqueConstraintException(String constraintName) {
        return new DataIntegrityViolationException(
                "duplicate",
                new ConstraintViolationException(
                        "duplicate", new SQLException("duplicate", "23505"), constraintName));
    }
}
