package com.tnt.hire_vn.security.auth.dto;

import com.tnt.hire_vn.user.enums.UserRole;

public record AuthResponse(
        String accessToken, String tokenType, long expiresIn, Long userId, UserRole role) {
    public static AuthResponse of(Long userId, UserRole role, String accessToken, long expiresIn) {
        return new AuthResponse(accessToken, "Bearer", expiresIn / 1000, userId, role);
    }
}
