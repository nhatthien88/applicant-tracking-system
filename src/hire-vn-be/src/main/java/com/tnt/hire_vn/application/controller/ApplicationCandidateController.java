package com.tnt.hire_vn.application.controller;

import com.tnt.hire_vn.application.dto.request.ApplyJobRequest;
import com.tnt.hire_vn.application.dto.response.ApplicationDetailResponse;
import com.tnt.hire_vn.application.service.ApplicationService;
import com.tnt.hire_vn.security.userdetails.CustomUserDetails;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/candidate/jobs")
public class ApplicationCandidateController {
    private final ApplicationService applicationService;

    @PostMapping("{jobId}/applications")
    public ResponseEntity<ApplicationDetailResponse> applyJob(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long jobId,
            @Valid @RequestBody ApplyJobRequest request) {
        ApplicationDetailResponse response =
                applicationService.applyJob(currentUser.getUserId(), jobId, request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
