package com.tnt.hire_vn.security.auth.service;

import com.tnt.hire_vn.security.auth.dto.AuthResponse;
import com.tnt.hire_vn.security.auth.dto.LoginRequest;
import com.tnt.hire_vn.security.jwt.JwtProperties;
import com.tnt.hire_vn.security.jwt.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthService {
        private final AuthenticationManager authenticationManager;
        private final JwtService jwtService;
        private final JwtProperties jwtProperties;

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
}
