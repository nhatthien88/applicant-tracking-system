package com.tnt.hire_vn.security.auth.dto;

public record AuthResponse(
        String accessToken,
        String tokenType,
        long expiresIn
) {
    public static AuthResponse of(String accessToken, long expiresIn){
        return new AuthResponse(accessToken, "Bearer", expiresIn/1000);
    }
}
