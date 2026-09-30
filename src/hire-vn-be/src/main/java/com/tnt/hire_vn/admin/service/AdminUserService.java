package com.tnt.hire_vn.admin.service;

import com.tnt.hire_vn.admin.dto.AdminUserResponse;
import com.tnt.hire_vn.admin.dto.CreateStaffUserRequest;
import com.tnt.hire_vn.common.audit.service.AuditLogService;
import com.tnt.hire_vn.common.exception.BadRequestException;
import com.tnt.hire_vn.common.exception.ConflictException;
import com.tnt.hire_vn.common.persistence.UniqueConstraintViolationDetector;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.entity.UserProfile;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserProfileRepository;
import com.tnt.hire_vn.user.repository.UserRepository;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AdminUserService {
    private static final Set<String> USER_EMAIL_CONSTRAINTS = Set.of("uc_users_email");

    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    /**
     * Creates an HR or interviewer staff account and records the sensitive action.
     *
     * @param adminId authenticated administrator identifier
     * @param request staff account creation data
     * @return created staff user response
     * @throws BadRequestException when the requested role is not allowed
     * @throws ConflictException when the email is already used
     */
    @Transactional
    public AdminUserResponse createStaffUser(Long adminId, CreateStaffUserRequest request) {
        validateStaffRole(request.role());
        String normalizedEmail = request.email().trim().toLowerCase();

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new ConflictException("Email already exists: " + normalizedEmail);
        }
        User user =
                User.builder()
                        .email(normalizedEmail)
                        .passwordHash(passwordEncoder.encode(request.password()))
                        .role(request.role())
                        .isActive(true)
                        .build();

        User savedUser = saveUserOrThrowDuplicate(user, normalizedEmail);
        UserProfile userProfile =
                UserProfile.builder().user(savedUser).fullName(request.fullName()).build();
        userProfileRepository.save(userProfile);

        // BR-07: account creation is a sensitive admin action, but the audit payload excludes PII.
        auditLogService.recordStaffUserCreation(
                userRepository.getReferenceById(adminId), savedUser.getId());
        return new AdminUserResponse(
                savedUser.getId(),
                savedUser.getEmail(),
                userProfile.getFullName(),
                savedUser.getRole(),
                savedUser.isActive(),
                savedUser.getCreatedAt());
    }

    private void validateStaffRole(UserRole role) {
        if (role != UserRole.HR && role != UserRole.INTERVIEWER) {
            throw new BadRequestException(
                    "Role '"
                            + role
                            + "' is not allowed. Admin can only create HR or INTERVIEWER accounts");
        }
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

    /**
     * Returns users with their profile names for admin management and records PII access.
     *
     * @param adminId authenticated administrator identifier
     * @param pageable pagination and sorting options
     * @return paged admin user responses
     */
    @Transactional
    public Page<AdminUserResponse> getUsers(Long adminId, Pageable pageable) {
        Page<User> userPage = userRepository.findAll(pageable);

        // BR-07: the response includes account email and name, so record the authorized access.
        auditLogService.recordAdminUsersView(
                userRepository.getReferenceById(adminId), userPage.getNumberOfElements());

        if (userPage.isEmpty()) {
            return Page.empty(pageable);
        }

        List<Long> userIds = userPage.getContent().stream().map(User::getId).toList();

        Map<Long, UserProfile> profilesByUserId =
                userProfileRepository.findByUserIdIn(userIds).stream()
                        .collect(
                                Collectors.toMap(
                                        profile -> profile.getUser().getId(), Function.identity()));

        return userPage.map(
                user -> {
                    UserProfile profile = profilesByUserId.get(user.getId());

                    return new AdminUserResponse(
                            user.getId(),
                            user.getEmail(),
                            profile != null ? profile.getFullName() : null,
                            user.getRole(),
                            user.isActive(),
                            user.getCreatedAt());
                });
    }
}
