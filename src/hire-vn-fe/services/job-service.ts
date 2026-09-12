import { apiRequest } from "./api";
import { CreateJobRequest, JobResponse, UpdateJobRequest, UpdateJobStatusRequest } from "@/types/job";
import { PageResponse } from "@/types/api";

/**
 * Lấy danh sách việc làm mở (OPEN) cho ứng viên với phân trang 0-based
 * GET /api/v1/candidate/jobs?page={page}&size={size}
 */
export async function getCandidateJobs(page = 0, size = 10, signal?: AbortSignal): Promise<PageResponse<JobResponse>> {
  return apiRequest<PageResponse<JobResponse>>(`/api/v1/candidate/jobs?page=${page}&size=${size}`, { signal });
}

/**
 * Lấy thông tin chi tiết một tin tuyển dụng theo ID cho ứng viên
 * GET /api/v1/candidate/jobs/{jobId}
 */
export async function getCandidateJobById(jobId: number, signal?: AbortSignal): Promise<JobResponse> {
  return apiRequest<JobResponse>(`/api/v1/candidate/jobs/${jobId}`, {
    signal,
  });
}

/**
 * Lấy danh sách tin tuyển dụng do HR quản lý với phân trang 0-based
 * GET /api/v1/hr/jobs?page={page}&size={size}
 */
export async function getHrJobs(page = 0, size = 10, signal?: AbortSignal): Promise<PageResponse<JobResponse>> {
  return apiRequest<PageResponse<JobResponse>>(`/api/v1/hr/jobs?page=${page}&size=${size}`, { signal });
}

/**
 * Lấy thông tin chi tiết một tin tuyển dụng theo ID cho HR
 * GET /api/v1/hr/jobs/{jobId}
 */
export async function getHrJobById(jobId: number, signal?: AbortSignal): Promise<JobResponse> {
  return apiRequest<JobResponse>(`/api/v1/hr/jobs/${jobId}`, {
    signal,
  });
}

/**
 * Tạo mới tin tuyển dụng
 * POST /api/v1/hr/jobs
 */
export async function createHrJob(request: CreateJobRequest, signal?: AbortSignal): Promise<JobResponse> {
  return apiRequest<JobResponse>("/api/v1/hr/jobs", {
    method: "POST",
    body: request,
    signal,
  });
}

/**
 * Chỉnh sửa nội dung tin tuyển dụng kèm version
 * PUT /api/v1/hr/jobs/{jobId}
 */
export async function updateHrJob(
  jobId: number,
  request: UpdateJobRequest,
  signal?: AbortSignal,
): Promise<JobResponse> {
  return apiRequest<JobResponse>(`/api/v1/hr/jobs/${jobId}`, {
    method: "PUT",
    body: request,
    signal,
  });
}

/**
 * Cập nhật trạng thái vòng đời tin tuyển dụng kèm version
 * PATCH /api/v1/hr/jobs/{jobId}/status
 */
export async function updateHrJobStatus(
  jobId: number,
  request: UpdateJobStatusRequest,
  signal?: AbortSignal,
): Promise<JobResponse> {
  return apiRequest<JobResponse>(`/api/v1/hr/jobs/${jobId}/status`, {
    method: "PATCH",
    body: request,
    signal,
  });
}
