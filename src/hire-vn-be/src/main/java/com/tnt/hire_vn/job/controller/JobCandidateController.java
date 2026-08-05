package com.tnt.hire_vn.job.controller;

import com.tnt.hire_vn.job.dto.JobResponse;
import com.tnt.hire_vn.job.service.JobService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/candidate/jobs")
@RequiredArgsConstructor
public class JobCandidateController {
    private final JobService jobService;

    @GetMapping("all-jobs")
    public ResponseEntity<Page<JobResponse>> getAllOpenJobs(
            @PageableDefault(
                    size = 10,
                    sort = "createdAt",
                    direction = Sort.Direction.DESC
            )
            Pageable pageable
    ){
        return ResponseEntity.ok(jobService.getAllOpenJobs(pageable));
    }

    @GetMapping("{jobId}")
    public ResponseEntity<JobResponse> getJobDetail( @PathVariable Long jobId){
        return ResponseEntity.ok(jobService.getJobDetail(jobId));
    }

}
