package com.tnt.hire_vn.application.controller;

import com.tnt.hire_vn.application.dto.request.UpdateApplicationStatusRequest;
import com.tnt.hire_vn.application.dto.response.ApplicationDetailResponse;
import com.tnt.hire_vn.application.dto.response.ApplicationStatusHistoryResponse;
import com.tnt.hire_vn.application.dto.response.ApplicationSummaryResponse;
import com.tnt.hire_vn.application.enums.ApplicationStatus;
import com.tnt.hire_vn.application.service.ApplicationService;
import com.tnt.hire_vn.application.service.ApplicationStatusService;
import com.tnt.hire_vn.common.dto.PageResponse;
import com.tnt.hire_vn.resume.dto.request.ReviewParsedResumeRequest;
import com.tnt.hire_vn.resume.dto.response.ResumeReviewResponse;
import com.tnt.hire_vn.resume.service.ResumeReviewService;
import com.tnt.hire_vn.security.userdetails.CustomUserDetails;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/hr/jobs/{jobId}/applications")
public class ApplicationHrController {
    private final ApplicationService applicationService;
    private final ApplicationStatusService applicationStatusService;
    private final ResumeReviewService resumeReviewService;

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

    @PatchMapping("{applicationId}/status")
    public ResponseEntity<ApplicationStatus> updateApplicationStatus(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long jobId,
            @PathVariable Long applicationId,
            @Valid @RequestBody UpdateApplicationStatusRequest request) {
        return ResponseEntity.ok(
                applicationStatusService.updateStatusForHr(
                        currentUser.getUserId(), jobId, applicationId, request));
    }

    @GetMapping("{applicationId}/status-history")
    public ResponseEntity<List<ApplicationStatusHistoryResponse>> getApplicationStatusHistory(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long jobId,
            @PathVariable Long applicationId) {
        return ResponseEntity.ok(
                applicationStatusService.getHistoryForHr(
                        currentUser.getUserId(), jobId, applicationId));
    }

    @GetMapping("{applicationId}/parsed-resume")
    public ResponseEntity<ResumeReviewResponse> getParsedResumeForReview(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long jobId,
            @PathVariable Long applicationId) {
        return ResponseEntity.ok(
                resumeReviewService.getResumeForReview(
                        currentUser.getUserId(), jobId, applicationId));
    }

    @PatchMapping("{applicationId}/parsed-resume")
    public ResponseEntity<ResumeReviewResponse> reviewParsedResume(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long jobId,
            @PathVariable Long applicationId,
            @Valid @RequestBody ReviewParsedResumeRequest request) {
        return ResponseEntity.ok(
                resumeReviewService.reviewParsedResume(
                        currentUser.getUserId(), jobId, applicationId, request));
    }
}
