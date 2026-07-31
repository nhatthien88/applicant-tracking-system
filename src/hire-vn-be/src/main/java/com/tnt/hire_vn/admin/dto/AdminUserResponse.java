package com.tnt.hire_vn.admin.dto;

import com.tnt.hire_vn.user.enums.UserRole;

import java.time.Instant;

public record AdminUserResponse(
        Long id,
        String email,
        String fullName,
        UserRole role,
        boolean active,
        Instant createdAt
) {
}
