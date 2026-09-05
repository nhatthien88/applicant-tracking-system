package com.tnt.hire_vn.application.controller;

import com.tnt.hire_vn.application.dto.request.ApplyJobRequest;
import com.tnt.hire_vn.application.dto.response.ApplicationDetailResponse;
import com.tnt.hire_vn.application.dto.response.CandidateApplicationSummaryResponse;
import com.tnt.hire_vn.application.service.ApplicationService;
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
@RequiredArgsConstructor
@RequestMapping("/api/v1/candidate")
public class ApplicationCandidateController {
    private final ApplicationService applicationService;

    @PostMapping("jobs/{jobId}/applications")
    public ResponseEntity<ApplicationDetailResponse> applyJob(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long jobId,
            @Valid @RequestBody ApplyJobRequest request) {
        ApplicationDetailResponse response =
                applicationService.applyJob(currentUser.getUserId(), jobId, request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("applications")
    public ResponseEntity<PageResponse<CandidateApplicationSummaryResponse>> getMyApplications(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC)
                    Pageable pageable) {
        return ResponseEntity.ok(
                PageResponse.from(
                        applicationService.getMyApplications(currentUser.getUserId(), pageable)));
    }

    @GetMapping("applications/{applicationId}")
    public ResponseEntity<ApplicationDetailResponse> getMyApplicationDetail(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long applicationId) {
        return ResponseEntity.ok(
                applicationService.getMyApplicationDetail(currentUser.getUserId(), applicationId));
    }
}
