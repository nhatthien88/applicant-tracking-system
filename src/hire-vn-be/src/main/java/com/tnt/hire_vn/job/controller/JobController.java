package com.tnt.hire_vn.job.controller;

import com.tnt.hire_vn.job.dto.CreateJobRequest;
import com.tnt.hire_vn.job.dto.JobResponse;
import com.tnt.hire_vn.job.service.JobService;
import com.tnt.hire_vn.security.userdetails.CustomUserDetails;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/hr/jobs")
@RequiredArgsConstructor
public class JobController {
    private final JobService jobService;

    @PostMapping
    public ResponseEntity<JobResponse> createJob(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody CreateJobRequest request){
        JobResponse response = jobService.createJob(currentUser.getUserId(), request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
