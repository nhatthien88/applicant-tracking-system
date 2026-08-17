package com.tnt.hire_vn.config.bootstrap;

import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.entity.UserProfile;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserProfileRepository;
import com.tnt.hire_vn.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@RequiredArgsConstructor
@Slf4j
public class AdminBootstrapInitializer implements ApplicationRunner {

    private final AdminBootstrapProperties adminBootstrapProperties;
    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!adminBootstrapProperties.enabled()) {
            log.info("Admin bootstrap is disabled");
            return;
        }

        if (userRepository.existsByRole(UserRole.ADMIN)) {
            log.info("Admin account already exists, skipping bootstrap");
            return;
        }

        validateBootstrapProperties();

        String normalizedEmail = adminBootstrapProperties.email().trim().toLowerCase();

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new IllegalStateException(
                    "Cannot bootstrap admin: email already belongs to another account");
        }

        User admin =
                User.builder()
                        .email(normalizedEmail)
                        .passwordHash(passwordEncoder.encode(adminBootstrapProperties.password()))
                        .role(UserRole.ADMIN)
                        .isActive(true)
                        .build();

        User savedAdmin = userRepository.save(admin);

        UserProfile profile =
                UserProfile.builder()
                        .user(savedAdmin)
                        .fullName(adminBootstrapProperties.fullName().trim())
                        .build();

        userProfileRepository.save(profile);

        log.info("Bootstrap admin account created successfully: {}", normalizedEmail);
    }

    private void validateBootstrapProperties() {
        if (adminBootstrapProperties.email() == null
                || adminBootstrapProperties.email().isBlank()) {
            throw new IllegalStateException(
                    "ADMIN_EMAIL is required when admin bootstrap is enabled");
        }

        if (adminBootstrapProperties.password() == null
                || adminBootstrapProperties.password().length() < 8
                || adminBootstrapProperties.password().length() > 72) {
            throw new IllegalStateException("ADMIN_PASSWORD must be between 8 and 72 characters");
        }

        if (adminBootstrapProperties.fullName() == null
                || adminBootstrapProperties.fullName().isBlank()) {
            throw new IllegalStateException(
                    "ADMIN_FULL_NAME is required when admin bootstrap is enabled");
        }
    }
}
