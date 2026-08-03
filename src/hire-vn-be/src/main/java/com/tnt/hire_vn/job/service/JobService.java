package com.tnt.hire_vn.job.service;


import com.tnt.hire_vn.job.dto.CreateJobRequest;
import com.tnt.hire_vn.job.dto.JobResponse;
import com.tnt.hire_vn.job.entity.Job;
import com.tnt.hire_vn.job.repository.JobRepository;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import java.util.NoSuchElementException;

@Service
@RequiredArgsConstructor
public class JobService {
    private final JobRepository jobRepository;
    private final UserRepository userRepository;

    @Transactional
    public JobResponse createJob(Long hrId, CreateJobRequest request){
        User hr = userRepository.findById(hrId)
                .orElseThrow(() ->
                        new NoSuchElementException("Hr user not found whit id: " + hrId)
                );
        if(hr.getRole() != UserRole.HR){
            throw new IllegalArgumentException("Only Hr user can create jobs");
        }
        if (!hr.isActive()) {
            throw new AccessDeniedException("Inactive HR account cannot create jobs");
        }

        Job job = Job.builder()
                .hr(hr)
                .title(request.title().trim())
                .description(request.description().trim())
                .requirements(request.requirements().trim())
                .benefits(normalizeNullableText(request.benefits()))
                .location(request.location().trim())
                .deadline(request.deadline())
                .build();

        Job savedJob = jobRepository.save(job);

        return toJobResponse(savedJob);

    }

    private JobResponse toJobResponse(Job job) {
        return new JobResponse(
                job.getId(),
                job.getHr().getId(),
                job.getTitle(),
                job.getDescription(),
                job.getRequirements(),
                job.getBenefits(),
                job.getLocation(),
                job.getDeadline(),
                job.getJobStatus(),
                job.getCreatedAt(),
                job.getUpdatedAt()
        );
    }













    private String normalizeNullableText(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
