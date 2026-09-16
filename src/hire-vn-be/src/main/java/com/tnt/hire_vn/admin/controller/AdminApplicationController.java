package com.tnt.hire_vn.admin.controller;

import com.tnt.hire_vn.application.dto.request.UpdateApplicationStatusRequest;
import com.tnt.hire_vn.application.dto.response.ApplicationStatusHistoryResponse;
import com.tnt.hire_vn.application.enums.ApplicationStatus;
import com.tnt.hire_vn.application.service.ApplicationStatusService;
import com.tnt.hire_vn.common.dto.PageResponse;
import com.tnt.hire_vn.security.userdetails.CustomUserDetails;
import jakarta.validation.Valid;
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
@RequestMapping("/api/v1/admin/applications")
public class AdminApplicationController {
    private final ApplicationStatusService applicationStatusService;

    @PatchMapping("{applicationId}/status")
    public ResponseEntity<ApplicationStatus> updateApplicationStatus(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long applicationId,
            @Valid @RequestBody UpdateApplicationStatusRequest request) {
        return ResponseEntity.ok(
                applicationStatusService.updateStatusForAdmin(
                        currentUser.getUserId(), applicationId, request));
    }

    @GetMapping("{applicationId}/status-history")
    public ResponseEntity<PageResponse<ApplicationStatusHistoryResponse>>
            getApplicationStatusHistory(
                    @PathVariable Long applicationId,
                    @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.ASC)
                            Pageable pageable) {
        return ResponseEntity.ok(
                PageResponse.from(
                        applicationStatusService.getHistoryForAdmin(applicationId, pageable)));
    }
}
