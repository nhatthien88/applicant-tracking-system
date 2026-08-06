package com.tnt.hire_vn.user.dto;

public record ProfileResponse(
        Long userId,
        String email,
        String fullName,
        String phoneNumber,
        String location,
        String personalLink
) {
}
