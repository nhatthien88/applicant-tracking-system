import { apiRequest } from "./api";
import { ResumeResponse, ResumeReviewResponse, ReviewParsedResumeRequest } from "@/types/resume";
import { PageResponse } from "@/types/api";

/**
 * Lấy danh sách toàn bộ CV đang hoạt động của ứng viên (tối đa 3 bản)
 * Backend trả về cấu trúc PageResponse<ResumeResponse>
 */
export async function getResumes(signal?: AbortSignal): Promise<PageResponse<ResumeResponse>> {
  return apiRequest<PageResponse<ResumeResponse>>("/api/v1/candidate/resumes", {
    signal,
  });
}

/**
 * Tải lên file CV định dạng PDF
 */
export async function uploadResume(file: File, signal?: AbortSignal): Promise<ResumeResponse> {
  const formData = new FormData();
  formData.append("file", file);

  return apiRequest<ResumeResponse>("/api/v1/candidate/resumes", {
    method: "POST",
    body: formData,
    signal,
  });
}

/**
 * Xóa một bản CV của ứng viên (Soft delete tại Backend)
 */
export async function deleteResume(resumeId: number, signal?: AbortSignal): Promise<void> {
  return apiRequest<void>(`/api/v1/candidate/resumes/${resumeId}`, {
    method: "DELETE",
    signal,
  });
}

/**
 * Lấy chi tiết kết quả trích xuất và trạng thái review của CV cho HR
 * GET /api/v1/hr/jobs/{jobId}/applications/{applicationId}/parsed-resume
 */
export async function getParsedResume(
  jobId: number,
  applicationId: number,
  signal?: AbortSignal,
): Promise<ResumeReviewResponse> {
  return apiRequest<ResumeReviewResponse>(`/api/v1/hr/jobs/${jobId}/applications/${applicationId}/parsed-resume`, {
    signal,
  });
}

/**
 * HR chỉnh sửa và xác nhận kết quả review dữ liệu CV trích xuất
 * PATCH /api/v1/hr/jobs/{jobId}/applications/{applicationId}/parsed-resume
 */
export async function reviewParsedResume(
  jobId: number,
  applicationId: number,
  data: ReviewParsedResumeRequest,
  signal?: AbortSignal,
): Promise<ResumeReviewResponse> {
  return apiRequest<ResumeReviewResponse>(`/api/v1/hr/jobs/${jobId}/applications/${applicationId}/parsed-resume`, {
    method: "PATCH",
    body: JSON.stringify(data),
    signal,
  });
}

/**
 * Thử lại trích xuất CV khi trạng thái xử lý trước đó là FAILED
 * POST /api/v1/candidate/resumes/{resumeId}/parse/retry
 */
export async function retryResumeParsing(resumeId: number, signal?: AbortSignal): Promise<ResumeResponse> {
  return apiRequest<ResumeResponse>(`/api/v1/candidate/resumes/${resumeId}/parse/retry`, {
    method: "POST",
    signal,
  });
}
