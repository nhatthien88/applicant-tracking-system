package com.tnt.hire_vn.user.controller;

import com.tnt.hire_vn.security.userdetails.CustomUserDetails;
import com.tnt.hire_vn.user.dto.ProfileResponse;
import com.tnt.hire_vn.user.dto.UpdateProfileRequest;
import com.tnt.hire_vn.user.service.ProfileService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class ProfileController {

    private final ProfileService profileService;

    @GetMapping("profile")
    public ResponseEntity<ProfileResponse> getProfile(
            @AuthenticationPrincipal CustomUserDetails currentUser
            ){
        return ResponseEntity.ok(profileService.getProfile(currentUser.getUserId()));
    }

    @PatchMapping("profile")
    public ResponseEntity<ProfileResponse> updateProfile(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody UpdateProfileRequest request
    ){
        return ResponseEntity.ok(profileService.updateProfile(currentUser.getUserId(), request));
    }




}
