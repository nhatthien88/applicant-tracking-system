package com.tnt.hire_vn.application.controller;

import com.tnt.hire_vn.application.dto.response.ApplicationDetailResponse;
import com.tnt.hire_vn.application.dto.response.ApplicationSummaryResponse;
import com.tnt.hire_vn.application.service.ApplicationService;
import com.tnt.hire_vn.common.dto.PageResponse;
import com.tnt.hire_vn.security.userdetails.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/hr/jobs/{jobId}/applications")
public class ApplicationHrController {
    private final ApplicationService applicationService;

    @GetMapping
    public ResponseEntity<PageResponse<ApplicationSummaryResponse>> getApplicationsByJob(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long jobId,
            @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC)
                    Pageable pageable) {
        return ResponseEntity.ok(
                PageResponse.from(
                        applicationService.getApplicationsByJob(
                                currentUser.getUserId(), jobId, pageable)));
    }

    @GetMapping("{applicationId}")
    public ResponseEntity<ApplicationDetailResponse> getApplicationDetail(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long jobId,
            @PathVariable Long applicationId) {
        return ResponseEntity.ok(
                applicationService.getApplicationDetail(
                        currentUser.getUserId(), jobId, applicationId));
    }
}
