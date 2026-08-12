package com.tnt.hire_vn.admin.dto;

import com.tnt.hire_vn.user.enums.UserRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateStaffUserRequest(
        @NotBlank(message = "Full name is required") String fullName,
        @NotBlank(message = "Email is required") @Email(message = "Email is invalid") String email,
        @NotBlank(message = "Password is required")
                @Size(min = 8, max = 72, message = "Password must be between 8 and 72 characters")
                String password,
        @NotNull(message = "Role is required") UserRole role) {}
