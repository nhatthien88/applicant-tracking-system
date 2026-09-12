package com.tnt.hire_vn.config.bootstrap;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.entity.UserProfile;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserProfileRepository;
import com.tnt.hire_vn.user.repository.UserRepository;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class DemoAccountBootstrapInitializerTest {

    private static final String HR_EMAIL = "hr.demo@example.test";
    private static final String CANDIDATE_EMAIL = "candidate.demo@example.test";
    private static final String DEMO_PASSWORD = "demo-password";

    @Mock private UserRepository userRepository;
    @Mock private UserProfileRepository userProfileRepository;
    @Mock private PasswordEncoder passwordEncoder;

    @InjectMocks private DemoAccountBootstrapInitializer demoAccountBootstrapInitializer;

    @Test
    void run_whenDisabled_shouldNotAccessPersistence() {
        setProperties(false, HR_EMAIL, CANDIDATE_EMAIL);

        demoAccountBootstrapInitializer.run(new DefaultApplicationArguments());

        verifyNoInteractions(userRepository, userProfileRepository, passwordEncoder);
    }

    @Test
    void run_whenEnabled_shouldCreateActiveHrAndCandidateProfiles() {
        setProperties(true, " HR.Demo@Example.Test ", " candidate.demo@example.test ");
        when(userRepository.findByEmail(HR_EMAIL)).thenReturn(Optional.empty());
        when(userRepository.findByEmail(CANDIDATE_EMAIL)).thenReturn(Optional.empty());
        when(passwordEncoder.encode(DEMO_PASSWORD)).thenReturn("encoded-demo-password");
        when(userRepository.save(any(User.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        demoAccountBootstrapInitializer.run(new DefaultApplicationArguments());

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository, times(2)).save(userCaptor.capture());

        User hr = userCaptor.getAllValues().get(0);
        assertEquals(HR_EMAIL, hr.getEmail());
        assertEquals(UserRole.HR, hr.getRole());
        assertTrue(hr.isActive());

        User candidate = userCaptor.getAllValues().get(1);
        assertEquals(CANDIDATE_EMAIL, candidate.getEmail());
        assertEquals(UserRole.CANDIDATE, candidate.getRole());
        assertTrue(candidate.isActive());

        ArgumentCaptor<UserProfile> profileCaptor = ArgumentCaptor.forClass(UserProfile.class);
        verify(userProfileRepository, times(2)).save(profileCaptor.capture());
        assertEquals("Demo HR", profileCaptor.getAllValues().get(0).getFullName());
        assertEquals("Demo Candidate", profileCaptor.getAllValues().get(1).getFullName());
        verify(passwordEncoder, times(2)).encode(DEMO_PASSWORD);
    }

    @Test
    void run_whenConfiguredAccountAlreadyExistsWithExpectedRole_shouldSkipIt() {
        setProperties(true, HR_EMAIL, CANDIDATE_EMAIL);
        User existingHr =
                User.builder()
                        .email(HR_EMAIL)
                        .role(UserRole.HR)
                        .passwordHash("stored-hash")
                        .build();
        when(userRepository.findByEmail(HR_EMAIL)).thenReturn(Optional.of(existingHr));
        when(userRepository.findByEmail(CANDIDATE_EMAIL)).thenReturn(Optional.empty());
        when(passwordEncoder.encode(DEMO_PASSWORD)).thenReturn("encoded-demo-password");
        when(userRepository.save(any(User.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        demoAccountBootstrapInitializer.run(new DefaultApplicationArguments());

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        assertEquals(UserRole.CANDIDATE, userCaptor.getValue().getRole());
        verify(userProfileRepository).save(any(UserProfile.class));
        verify(passwordEncoder).encode(DEMO_PASSWORD);
    }

    @Test
    void run_whenConfiguredEmailBelongsToAnotherRole_shouldFailWithoutCreatingAccounts() {
        setProperties(true, HR_EMAIL, CANDIDATE_EMAIL);
        User existingCandidate =
                User.builder()
                        .email(HR_EMAIL)
                        .role(UserRole.CANDIDATE)
                        .passwordHash("stored-hash")
                        .build();
        when(userRepository.findByEmail(HR_EMAIL)).thenReturn(Optional.of(existingCandidate));

        IllegalStateException exception =
                assertThrows(
                        IllegalStateException.class,
                        () ->
                                demoAccountBootstrapInitializer.run(
                                        new DefaultApplicationArguments()));

        assertEquals(
                "Cannot bootstrap HR: email already belongs to a CANDIDATE account",
                exception.getMessage());
        verify(userRepository, never()).save(any(User.class));
        verifyNoInteractions(userProfileRepository, passwordEncoder);
    }

    private void setProperties(boolean enabled, String hrEmail, String candidateEmail) {
        DemoAccountBootstrapProperties properties =
                new DemoAccountBootstrapProperties(
                        enabled,
                        hrEmail,
                        DEMO_PASSWORD,
                        "Demo HR",
                        candidateEmail,
                        DEMO_PASSWORD,
                        "Demo Candidate");
        org.springframework.test.util.ReflectionTestUtils.setField(
                demoAccountBootstrapInitializer, "demoAccountBootstrapProperties", properties);
    }
}
