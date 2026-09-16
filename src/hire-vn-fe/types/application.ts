export type ApplicationStatus = "PENDING" | "ACCEPTED" | "REJECTED";

export type ApplyJobRequest = {
  resumeId: number;
};

export type ApplicationJobSummary = {
  id: number;
  title: string;
};

export type ApplicationCandidateSummary = {
  id: number;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  location?: string | null;
};

/**
 * Kiểu dữ liệu linh hoạt cho các trường AI trích xuất (có thể là chuỗi đã chuẩn hóa hoặc object có value, confidence, sourceText)
 */
export type ExtractedValue<T = string> =
  | T
  | {
      value?: T | null;
      confidence?: number;
      sourceText?: string;
    };

export type ParsedResumeExperience = {
  company?: ExtractedValue<string> | null;
  position?: ExtractedValue<string> | null;
  startDate?: ExtractedValue<string> | null;
  endDate?: ExtractedValue<string> | null;
  description?: ExtractedValue<string> | null;
};

export type ParsedResumeEducation = {
  school?: ExtractedValue<string> | null;
  degree?: ExtractedValue<string> | null;
  major?: ExtractedValue<string> | null;
  fieldOfStudy?: ExtractedValue<string> | null;
  startDate?: ExtractedValue<string> | null;
  endDate?: ExtractedValue<string> | null;
};

export type ParsedResumeSummary = {
  fullName?: ExtractedValue<string> | null;
  email?: ExtractedValue<string> | null;
  phoneNumber?: ExtractedValue<string> | null;
  summary?: ExtractedValue<string> | null;
  skills?: Array<ExtractedValue<string>> | null;
  experiences?: ParsedResumeExperience[] | null;
  educations?: ParsedResumeEducation[] | null;
  reviewStatus?: string | null;
};

export type ApplicationResumeSummary = {
  id: number;
  fileName: string;
  parsingStatus: string;
  parsedResume?: ParsedResumeSummary | null;
};

/**
 * Summary DTO cho danh sách đơn ứng tuyển của Candidate
 * GET /api/v1/candidate/applications
 */
export type CandidateApplicationSummaryResponse = {
  id: number;
  job: ApplicationJobSummary;
  resumeId: number;
  resumeFileName: string;
  status: ApplicationStatus;
  createdAt: string;
  updatedAt: string;
};

/**
 * Summary DTO cho danh sách đơn ứng tuyển của HR theo Job
 * GET /api/v1/hr/jobs/{jobId}/applications
 */
export type HrApplicationSummaryResponse = {
  id: number;
  candidateId: number;
  candidateFullName: string;
  candidateEmail: string;
  resumeId: number;
  resumeFileName: string;
  status: ApplicationStatus;
  createdAt: string;
};

/**
 * Detail DTO cho chi tiết đơn ứng tuyển và kết quả nộp đơn
 * GET /api/v1/candidate/applications/{applicationId}
 * POST /api/v1/candidate/jobs/{jobId}/applications
 */
export type ApplicationDetailResponse = {
  id: number;
  job: ApplicationJobSummary;
  candidate: ApplicationCandidateSummary;
  resume: ApplicationResumeSummary;
  status: ApplicationStatus;
  reviewedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

/**
 * Request DTO cập nhật trạng thái đơn ứng tuyển của HR
 * PATCH /api/v1/hr/jobs/{jobId}/applications/{applicationId}/status
 */
export type UpdateApplicationStatusRequest = {
  status: ApplicationStatus;
};

/**
 * DTO lịch sử thay đổi trạng thái đơn ứng tuyển
 * GET /api/v1/hr/jobs/{jobId}/applications/{applicationId}/status-history
 */
export type ApplicationStatusHistoryResponse = {
  id: number;
  fromStatus: ApplicationStatus;
  toStatus: ApplicationStatus;
  changedByUserId: number;
  changedAt: string;
};
