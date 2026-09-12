package com.tnt.hire_vn.resume.controller;

import com.tnt.hire_vn.common.dto.PageResponse;
import com.tnt.hire_vn.resume.dto.response.ResumeResponse;
import com.tnt.hire_vn.resume.service.ResumeService;
import com.tnt.hire_vn.security.userdetails.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/candidate/resumes")
@RequiredArgsConstructor
public class ResumeController {
    private final ResumeService resumeService;

    @PostMapping
    public ResponseEntity<ResumeResponse> uploadResume(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestParam("file") MultipartFile file) {
        ResumeResponse response = resumeService.uploadResume(currentUser.getUserId(), file);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<PageResponse<ResumeResponse>> getResumes(
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        return ResponseEntity.ok(
                PageResponse.fromList(resumeService.getResumes(currentUser.getUserId())));
    }

    @PostMapping("{resumeId}/parse/retry")
    public ResponseEntity<ResumeResponse> retryResumeParsing(
            @AuthenticationPrincipal CustomUserDetails currentUser, @PathVariable Long resumeId) {
        ResumeResponse response =
                resumeService.retryResumeParsing(currentUser.getUserId(), resumeId);
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(response);
    }

    @DeleteMapping("{resumeId}")
    public ResponseEntity<Void> deleteResume(
            @AuthenticationPrincipal CustomUserDetails currentUser, @PathVariable Long resumeId) {
        resumeService.deleteResume(currentUser.getUserId(), resumeId);
        return ResponseEntity.noContent().build();
    }
}
