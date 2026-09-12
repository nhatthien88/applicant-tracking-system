import { apiRequest } from "./api";
import {
  ApplyJobRequest,
  ApplicationDetailResponse,
  CandidateApplicationSummaryResponse,
  HrApplicationSummaryResponse,
  ApplicationStatus,
  ApplicationStatusHistoryResponse,
} from "@/types/application";
import { PageResponse } from "@/types/api";

/**
 * Lấy danh sách đơn ứng tuyển của ứng viên (phân trang)
 * GET /api/v1/candidate/applications?page={page}&size={size}
 */
export async function getCandidateApplications(
  page = 0,
  size = 10,
  signal?: AbortSignal,
): Promise<PageResponse<CandidateApplicationSummaryResponse>> {
  return apiRequest<PageResponse<CandidateApplicationSummaryResponse>>(
    `/api/v1/candidate/applications?page=${page}&size=${size}`,
    {
      method: "GET",
      signal,
    },
  );
}

/**
 * Lấy thông tin chi tiết một đơn ứng tuyển của ứng viên
 * GET /api/v1/candidate/applications/{applicationId}
 */
export async function getCandidateApplicationById(
  applicationId: number,
  signal?: AbortSignal,
): Promise<ApplicationDetailResponse> {
  return apiRequest<ApplicationDetailResponse>(`/api/v1/candidate/applications/${applicationId}`, {
    method: "GET",
    signal,
  });
}

/**
 * Nộp hồ sơ ứng tuyển vào vị trí việc làm bằng CV đã tải lên
 * POST /api/v1/candidate/jobs/{jobId}/applications
 */
export async function applyCandidateJob(
  jobId: number,
  request: ApplyJobRequest,
  signal?: AbortSignal,
): Promise<ApplicationDetailResponse> {
  return apiRequest<ApplicationDetailResponse>(`/api/v1/candidate/jobs/${jobId}/applications`, {
    method: "POST",
    body: { resumeId: request.resumeId },
    signal,
  });
}

/**
 * Lấy danh sách đơn ứng tuyển của một tin tuyển dụng dành cho HR (phân trang 0-based)
 * GET /api/v1/hr/jobs/{jobId}/applications?page={page}&size={size}
 */
export async function getHrApplicationsByJob(
  jobId: number,
  page = 0,
  size = 10,
  signal?: AbortSignal,
): Promise<PageResponse<HrApplicationSummaryResponse>> {
  return apiRequest<PageResponse<HrApplicationSummaryResponse>>(
    `/api/v1/hr/jobs/${jobId}/applications?page=${page}&size=${size}`,
    {
      method: "GET",
      signal,
    },
  );
}

/**
 * Lấy thông tin chi tiết một đơn ứng tuyển thuộc tin tuyển dụng của HR
 * GET /api/v1/hr/jobs/{jobId}/applications/{applicationId}
 */
export async function getHrApplicationById(
  jobId: number,
  applicationId: number,
  signal?: AbortSignal,
): Promise<ApplicationDetailResponse> {
  return apiRequest<ApplicationDetailResponse>(`/api/v1/hr/jobs/${jobId}/applications/${applicationId}`, {
    method: "GET",
    signal,
  });
}

/**
 * HR cập nhật trạng thái đơn ứng tuyển (ACCEPTED / REJECTED)
 * PATCH /api/v1/hr/jobs/{jobId}/applications/{applicationId}/status
 * Body: { status: "ACCEPTED" | "REJECTED" }
 * Trả về: raw enum string ("ACCEPTED" | "REJECTED")
 */
export async function updateHrApplicationStatus(
  jobId: number,
  applicationId: number,
  status: ApplicationStatus,
  signal?: AbortSignal,
): Promise<ApplicationStatus> {
  return apiRequest<ApplicationStatus>(`/api/v1/hr/jobs/${jobId}/applications/${applicationId}/status`, {
    method: "PATCH",
    body: { status },
    signal,
  });
}

/**
 * Lấy lịch sử thay đổi trạng thái của đơn ứng tuyển (phân trang 0-based query)
 * GET /api/v1/hr/jobs/{jobId}/applications/{applicationId}/status-history?page={page}&size={size}
 */
export async function getHrApplicationStatusHistory(
  jobId: number,
  applicationId: number,
  page = 0,
  size = 10,
  signal?: AbortSignal,
): Promise<PageResponse<ApplicationStatusHistoryResponse>> {
  return apiRequest<PageResponse<ApplicationStatusHistoryResponse>>(
    `/api/v1/hr/jobs/${jobId}/applications/${applicationId}/status-history?page=${page}&size=${size}`,
    {
      method: "GET",
      signal,
    },
  );
}

/**
 * Tải file CV PDF gốc của đơn ứng tuyển dành cho HR
 * GET /api/v1/hr/jobs/{jobId}/applications/{applicationId}/resume
 */
export async function getApplicationResumePdf(
  jobId: number,
  applicationId: number,
  signal?: AbortSignal,
): Promise<Blob> {
  return apiRequest<Blob>(`/api/v1/hr/jobs/${jobId}/applications/${applicationId}/resume`, {
    method: "GET",
    responseType: "blob",
    signal,
  });
}
