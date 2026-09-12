import { apiRequest } from "./api";
import { PageResponse } from "@/types/api";
import {
  MatchingConfigResponse,
  UpdateMatchingConfigRequest,
  MatchingRecalculationJobResponse,
  MatchResultResponse,
} from "@/types/matching";

/**
 * Lấy cấu hình trọng số và ngưỡng matching của tin tuyển dụng
 * GET /api/v1/hr/jobs/{jobId}/matches/config
 */
export async function getMatchingConfig(jobId: number, signal?: AbortSignal): Promise<MatchingConfigResponse> {
  return apiRequest<MatchingConfigResponse>(`/api/v1/hr/jobs/${jobId}/matches/config`, {
    method: "GET",
    signal,
  });
}

/**
 * Cập nhật cấu hình trọng số và ngưỡng matching của tin tuyển dụng (PATCH)
 * PATCH /api/v1/hr/jobs/{jobId}/matches/config
 */
export async function updateMatchingConfig(
  jobId: number,
  data: UpdateMatchingConfigRequest,
  signal?: AbortSignal,
): Promise<MatchingConfigResponse> {
  return apiRequest<MatchingConfigResponse>(`/api/v1/hr/jobs/${jobId}/matches/config`, {
    method: "PATCH",
    body: data,
    signal,
  });
}

/**
 * Kích hoạt tiến trình tính lại điểm matching bất đồng bộ cho tin tuyển dụng
 * POST /api/v1/hr/jobs/{jobId}/matches/recalculate
 */
export async function triggerRecalculateMatches(
  jobId: number,
  signal?: AbortSignal,
): Promise<MatchingRecalculationJobResponse> {
  return apiRequest<MatchingRecalculationJobResponse>(`/api/v1/hr/jobs/${jobId}/matches/recalculate`, {
    method: "POST",
    signal,
  });
}

/**
 * Lấy trạng thái của một job tính lại điểm matching cụ thể
 * GET /api/v1/hr/jobs/{jobId}/matches/recalculate/{recalculationJobId}
 */
export async function getRecalculationJobStatus(
  jobId: number,
  recalculationJobId: number,
  signal?: AbortSignal,
): Promise<MatchingRecalculationJobResponse> {
  return apiRequest<MatchingRecalculationJobResponse>(
    `/api/v1/hr/jobs/${jobId}/matches/recalculate/${recalculationJobId}`,
    {
      method: "GET",
      signal,
    },
  );
}

/**
 * Lấy danh sách ứng viên xếp hạng theo kết quả matching (có phân trang)
 * GET /api/v1/hr/jobs/{jobId}/matches?page={page}&size={size}
 */
export async function getJobMatches(
  jobId: number,
  page: number = 0,
  size: number = 10,
  signal?: AbortSignal,
): Promise<PageResponse<MatchResultResponse>> {
  return apiRequest<PageResponse<MatchResultResponse>>(`/api/v1/hr/jobs/${jobId}/matches?page=${page}&size=${size}`, {
    method: "GET",
    signal,
  });
}
