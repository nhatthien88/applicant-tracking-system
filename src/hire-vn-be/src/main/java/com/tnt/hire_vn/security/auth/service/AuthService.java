package com.tnt.hire_vn.security.auth.service;

import com.tnt.hire_vn.common.exception.EmailAlreadyExistsException;
import com.tnt.hire_vn.security.auth.dto.AuthResponse;
import com.tnt.hire_vn.security.auth.dto.LoginRequest;
import com.tnt.hire_vn.security.auth.dto.RegisterRequest;
import com.tnt.hire_vn.security.jwt.JwtProperties;
import com.tnt.hire_vn.security.jwt.JwtService;
import com.tnt.hire_vn.security.userdetails.CustomUserDetails;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthService {
        private final AuthenticationManager authenticationManager;
        private final JwtService jwtService;
        private final JwtProperties jwtProperties;
        private final UserRepository userRepository;
        private final PasswordEncoder passwordEncoder;

        public AuthResponse login(LoginRequest request){
            Authentication authentication =
                    authenticationManager.authenticate(
                             UsernamePasswordAuthenticationToken.unauthenticated(
                                    request.email(),
                                    request.password()
                            )
                    );
            UserDetails userDetails =
                    (UserDetails) authentication.getPrincipal();
            String accessToken = jwtService.generateAccessToken(userDetails);

            return AuthResponse.of(accessToken, jwtProperties.tokenExpiration());
        }

        public AuthResponse register(RegisterRequest request){
            String normalizedEmail = request.email().trim().toLowerCase();

            if(userRepository.existsByEmail(normalizedEmail)){
                throw new EmailAlreadyExistsException(normalizedEmail);
            }
            User user = User.builder()
                    .email(normalizedEmail)
                    .passwordHash(passwordEncoder.encode(request.password()))
                    .role(UserRole.CANDIDATE)
                    .isActive(true)
                    .build();

            User savedUser = userRepository.save(user);

            UserDetails userDetails =
                    new CustomUserDetails(savedUser);

            String accessToken =
                    jwtService.generateAccessToken(userDetails);

            return AuthResponse.of(accessToken, jwtProperties.tokenExpiration());
        }
}
