package com.tnt.hire_vn.job.controller;

import com.tnt.hire_vn.common.dto.PageResponse;
import com.tnt.hire_vn.job.dto.CreateJobRequest;
import com.tnt.hire_vn.job.dto.JobResponse;
import com.tnt.hire_vn.job.dto.UpdateJobRequest;
import com.tnt.hire_vn.job.dto.UpdateJobStatusRequest;
import com.tnt.hire_vn.job.service.JobService;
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
@RequestMapping("/api/v1/hr/jobs")
@RequiredArgsConstructor
public class JobHrController {
    private final JobService jobService;

    @PostMapping
    public ResponseEntity<JobResponse> createJob(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody CreateJobRequest request) {
        JobResponse response = jobService.createJob(currentUser.getUserId(), request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<PageResponse<JobResponse>> getMyJobs(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC)
                    Pageable pageable) {
        return ResponseEntity.ok(
                PageResponse.from(jobService.getMyJobs(currentUser.getUserId(), pageable)));
    }

    @GetMapping("{jobId}")
    public ResponseEntity<JobResponse> getMyJobDetail(
            @AuthenticationPrincipal CustomUserDetails currentUser, @PathVariable Long jobId) {
        return ResponseEntity.ok(jobService.getMyJobDetail(currentUser.getUserId(), jobId));
    }

    @PutMapping("{jobId}")
    public ResponseEntity<JobResponse> updateJob(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long jobId,
            @Valid @RequestBody UpdateJobRequest request) {
        return ResponseEntity.ok(jobService.updateJob(currentUser.getUserId(), jobId, request));
    }

    @PatchMapping("{jobId}/status")
    public ResponseEntity<JobResponse> updateJobStatus(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long jobId,
            @Valid @RequestBody UpdateJobStatusRequest request) {
        return ResponseEntity.ok(
                jobService.updateJobStatus(currentUser.getUserId(), jobId, request));
    }
}
