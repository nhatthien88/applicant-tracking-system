package com.tnt.hire_vn.admin.controller;

import com.tnt.hire_vn.admin.dto.AdminUserResponse;
import com.tnt.hire_vn.admin.dto.CreateStaffUserRequest;
import com.tnt.hire_vn.admin.service.AdminUserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.security.PrivateKey;

@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminUserController {
    private final AdminUserService adminUserService;

    @PostMapping
    public ResponseEntity<AdminUserResponse> createStaffUser(
            @Valid @RequestBody CreateStaffUserRequest request
    ) {
        AdminUserResponse response =
                adminUserService.createStaffUser(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }
}
