package com.tnt.hire_vn.admin.service;

import com.tnt.hire_vn.admin.dto.AdminUserResponse;
import com.tnt.hire_vn.admin.dto.CreateStaffUserRequest;
import com.tnt.hire_vn.common.exception.EmailAlreadyExistsException;
import com.tnt.hire_vn.common.exception.InvalidStaffRoleException;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.entity.UserProfile;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserProfileRepository;
import com.tnt.hire_vn.user.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AdminUserService {
    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public AdminUserResponse createStaffUser(CreateStaffUserRequest request){
        validateStaffRole(request.role());
        String nomalizedEmail = request.email().trim().toLowerCase();

        if(userRepository.existsByEmail(nomalizedEmail)){
            throw new EmailAlreadyExistsException(nomalizedEmail);
        }
        User user = User.builder()
                        .email(nomalizedEmail)
                        .passwordHash(passwordEncoder.encode(request.password()))
                        .role(request.role())
                        .isActive(true)
                        .build();

        User savedUser = userRepository.save(user);
        UserProfile userProfile = UserProfile.builder()
                .user(savedUser)
                .fullName(request.fullName())
                .build();
        userProfileRepository.save(userProfile);
        return new AdminUserResponse(
                savedUser.getId(),
                savedUser.getEmail(),
                userProfile.getFullName(),
                savedUser.getRole(),
                savedUser.isActive(),
                savedUser.getCreatedAt()
        );
    }
    private void validateStaffRole(UserRole role) {
        if (role != UserRole.HR
                && role != UserRole.INTERVIEWER) {
            throw new InvalidStaffRoleException(role);
        }
    }
}
