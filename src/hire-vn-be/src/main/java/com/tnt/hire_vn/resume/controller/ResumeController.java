package com.tnt.hire_vn.resume.controller;

import com.tnt.hire_vn.resume.dto.ResumeResponse;
import com.tnt.hire_vn.resume.service.ResumeService;
import com.tnt.hire_vn.security.userdetails.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/candidate/resumes")
@RequiredArgsConstructor
public class ResumeController {
    private final ResumeService resumeService;

    @PostMapping
    public ResponseEntity<ResumeResponse> uploadResume(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestParam("file")MultipartFile file
            ){
        ResumeResponse response = resumeService.uploadResume(currentUser.getUserId(), file);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
