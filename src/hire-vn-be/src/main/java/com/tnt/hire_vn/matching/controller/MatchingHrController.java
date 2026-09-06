package com.tnt.hire_vn.matching.controller;

import com.tnt.hire_vn.common.dto.PageResponse;
import com.tnt.hire_vn.matching.dto.request.UpdateMatchingConfigRequest;
import com.tnt.hire_vn.matching.dto.response.MatchResultResponse;
import com.tnt.hire_vn.matching.dto.response.MatchingConfigResponse;
import com.tnt.hire_vn.matching.dto.response.MatchingRecalculationResponse;
import com.tnt.hire_vn.matching.service.MatchingService;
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
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/hr/jobs/{jobId}/matches")
public class MatchingHrController {

    private final MatchingService matchingService;

    @GetMapping("config")
    public ResponseEntity<MatchingConfigResponse> getConfig(
            @AuthenticationPrincipal CustomUserDetails currentUser, @PathVariable Long jobId) {
        return ResponseEntity.ok(matchingService.getConfig(currentUser.getUserId(), jobId));
    }

    @PatchMapping("config")
    public ResponseEntity<MatchingConfigResponse> updateConfig(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long jobId,
            @Valid @RequestBody UpdateMatchingConfigRequest request) {
        return ResponseEntity.ok(
                matchingService.updateConfig(currentUser.getUserId(), jobId, request));
    }

    @PostMapping("recalculate")
    public ResponseEntity<MatchingRecalculationResponse> recalculateMatches(
            @AuthenticationPrincipal CustomUserDetails currentUser, @PathVariable Long jobId) {
        return ResponseEntity.ok(
                matchingService.recalculateMatches(currentUser.getUserId(), jobId));
    }

    @GetMapping
    public ResponseEntity<PageResponse<MatchResultResponse>> getMatchResults(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long jobId,
            @PageableDefault(size = 10, sort = "overallScore", direction = Sort.Direction.DESC)
                    Pageable pageable) {
        return ResponseEntity.ok(
                PageResponse.from(
                        matchingService.getMatchResults(currentUser.getUserId(), jobId, pageable)));
    }
}
