package com.tnt.hire_vn.admin.controller;

import com.tnt.hire_vn.admin.dto.AdminUserResponse;
import com.tnt.hire_vn.admin.dto.CreateStaffUserRequest;
import com.tnt.hire_vn.admin.service.AdminUserService;
import com.tnt.hire_vn.common.dto.PageResponse;
import com.tnt.hire_vn.security.userdetails.CustomUserDetails;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin/users")
@RequiredArgsConstructor
public class AdminUserController {
    private final AdminUserService adminUserService;

    @PostMapping
    public ResponseEntity<AdminUserResponse> createStaffUser(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody CreateStaffUserRequest request) {
        AdminUserResponse response =
                adminUserService.createStaffUser(currentUser.getUserId(), request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<PageResponse<AdminUserResponse>> getUsers(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC)
                    Pageable pageable) {
        return ResponseEntity.ok(
                PageResponse.from(adminUserService.getUsers(currentUser.getUserId(), pageable)));
    }
}
