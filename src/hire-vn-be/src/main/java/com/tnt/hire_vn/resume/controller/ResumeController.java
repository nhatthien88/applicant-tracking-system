package com.tnt.hire_vn.resume.controller;

import com.tnt.hire_vn.resume.dto.ResumeResponse;
import com.tnt.hire_vn.resume.service.ResumeService;
import com.tnt.hire_vn.security.userdetails.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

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

    @GetMapping
    public ResponseEntity<List<ResumeResponse>> getResumes(
            @AuthenticationPrincipal CustomUserDetails currUser
    ){
        return ResponseEntity.ok(resumeService.getResumes(currUser.getUserId()));
    }

    @DeleteMapping("{resumeId}")
    public ResponseEntity<Void> deleteResume(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long resumeId
            ){
        resumeService.deleteResume(currentUser.getUserId(), resumeId);
        return ResponseEntity.noContent().build();
    }

}
