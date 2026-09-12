package com.tnt.hire_vn.config.bootstrap;

import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.entity.UserProfile;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserProfileRepository;
import com.tnt.hire_vn.user.repository.UserRepository;
import java.util.Locale;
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
public class DemoAccountBootstrapInitializer implements ApplicationRunner {

    private final DemoAccountBootstrapProperties demoAccountBootstrapProperties;
    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!demoAccountBootstrapProperties.enabled()) {
            log.info("Demo account bootstrap is disabled");
            return;
        }

        validateBootstrapProperties();
        bootstrapAccount(
                "HR",
                demoAccountBootstrapProperties.hrEmail(),
                demoAccountBootstrapProperties.hrPassword(),
                demoAccountBootstrapProperties.hrFullName(),
                UserRole.HR);
        bootstrapAccount(
                "candidate",
                demoAccountBootstrapProperties.candidateEmail(),
                demoAccountBootstrapProperties.candidatePassword(),
                demoAccountBootstrapProperties.candidateFullName(),
                UserRole.CANDIDATE);
    }

    private void bootstrapAccount(
            String accountLabel, String email, String password, String fullName, UserRole role) {
        String normalizedEmail = normalizeEmail(email);
        User existingUser = userRepository.findByEmail(normalizedEmail).orElse(null);

        if (existingUser != null) {
            if (existingUser.getRole() != role) {
                throw new IllegalStateException(
                        "Cannot bootstrap "
                                + accountLabel
                                + ": email already belongs to a "
                                + existingUser.getRole()
                                + " account");
            }

            log.info(
                    "Demo {} account already exists, skipping bootstrap: {}",
                    accountLabel,
                    normalizedEmail);
            return;
        }

        User user =
                User.builder()
                        .email(normalizedEmail)
                        .passwordHash(passwordEncoder.encode(password))
                        .role(role)
                        .isActive(true)
                        .build();
        User savedUser = userRepository.save(user);

        UserProfile profile =
                UserProfile.builder().user(savedUser).fullName(fullName.trim()).build();
        userProfileRepository.save(profile);

        log.info("Demo {} account created successfully: {}", accountLabel, normalizedEmail);
    }

    private void validateBootstrapProperties() {
        validateAccountProperties(
                "DEMO_HR",
                demoAccountBootstrapProperties.hrEmail(),
                demoAccountBootstrapProperties.hrPassword(),
                demoAccountBootstrapProperties.hrFullName());
        validateAccountProperties(
                "DEMO_CANDIDATE",
                demoAccountBootstrapProperties.candidateEmail(),
                demoAccountBootstrapProperties.candidatePassword(),
                demoAccountBootstrapProperties.candidateFullName());

        if (normalizeEmail(demoAccountBootstrapProperties.hrEmail())
                .equals(normalizeEmail(demoAccountBootstrapProperties.candidateEmail()))) {
            throw new IllegalStateException("Demo HR and candidate emails must be different");
        }
    }

    private void validateAccountProperties(
            String propertyPrefix, String email, String password, String fullName) {
        if (email == null || email.isBlank()) {
            throw new IllegalStateException(
                    propertyPrefix + "_EMAIL is required when demo account bootstrap is enabled");
        }

        if (password == null || password.length() < 8 || password.length() > 72) {
            throw new IllegalStateException(
                    propertyPrefix + "_PASSWORD must be between 8 and 72 characters");
        }

        if (fullName == null || fullName.isBlank()) {
            throw new IllegalStateException(
                    propertyPrefix
                            + "_FULL_NAME is required when demo account bootstrap is enabled");
        }
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
