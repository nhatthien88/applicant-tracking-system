/**
 * Phân loại mức độ phù hợp của kết quả matching
 */
export type MatchCategory = "STRONG_MATCH" | "POTENTIAL_MATCH" | "LOW_MATCH";

/**
 * Trạng thái tiến trình tính lại điểm matching bất đồng bộ
 */
export type MatchingRecalculationStatus = "QUEUED" | "PROCESSING" | "SUCCEEDED" | "FAILED";

/**
 * Cấu hình trọng số và ngưỡng matching cho một tin tuyển dụng
 * GET /api/v1/hr/jobs/{jobId}/matches/config
 */
export type MatchingConfigResponse = {
  version: number;
  skillsWeight: number;
  experienceWeight: number;
  educationWeight: number;
  strongThreshold: number;
  potentialThreshold: number;
};

/**
 * Yêu cầu cập nhật cấu hình trọng số matching
 * PATCH /api/v1/hr/jobs/{jobId}/matches/config
 */
export type UpdateMatchingConfigRequest = {
  version: number;
  skillsWeight: number;
  experienceWeight: number;
  educationWeight: number;
  strongThreshold: number;
  potentialThreshold: number;
};

/**
 * Phản hồi trạng thái tiến trình tính lại điểm matching
 * POST /api/v1/hr/jobs/{jobId}/matches/recalculate
 * GET /api/v1/hr/jobs/{jobId}/matches/recalculate/{recalculationJobId}
 */
export type MatchingRecalculationJobResponse = {
  id: number;
  jobId: number;
  status: MatchingRecalculationStatus;
  eligibleApplicationCount: number | null;
  recalculatedCount: number | null;
  startedAt: string | null;
  completedAt: string | null;
  errorCode: string | null;
};

/**
 * DTO kết quả xếp hạng matching cho từng ứng viên
 * GET /api/v1/hr/jobs/{jobId}/matches
 */
export type MatchResultResponse = {
  rank: number;
  applicationId: number;
  candidateId: number;
  candidateFullName: string | null;
  overallScore: number;
  skillsScore: number;
  experienceScore: number;
  educationScore: number;
  matchCategory: MatchCategory;
  matchedSkills: string[];
  missingSkills: string[];
  explanation: Record<string, unknown>;
  calculatedAt: string;
};
