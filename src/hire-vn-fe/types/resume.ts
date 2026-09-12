export type ParsingStatus = "PENDING" | "PROCESSING" | "SUCCESS" | "FAILED";

export type ReviewStatus = "PENDING_REVIEW" | "REVIEWED";

export type MatchingRecalculationJobSummary = {
  id: number;
  jobId: number;
  status: "QUEUED" | "PROCESSING" | "SUCCEEDED" | "FAILED";
  eligibleApplicationCount: number | null;
  recalculatedCount: number | null;
  startedAt: string | null;
  completedAt: string | null;
  errorCode: string | null;
};

export type ResumeResponse = {
  id: number;
  candidateId: number;
  filePath: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  parsingStatus: ParsingStatus;
  createdAt: string;
  updatedAt: string;
};

/**
 * Tracing metadata từ AI extraction
 */
export type FieldSourceTrace<T = string> = {
  value?: T | null;
  confidence?: number;
  sourceText?: string;
};

export type ExperienceSourceTrace = {
  company?: FieldSourceTrace<string> | null;
  position?: FieldSourceTrace<string> | null;
  startDate?: FieldSourceTrace<string> | null;
  endDate?: FieldSourceTrace<string> | null;
  description?: FieldSourceTrace<string> | null;
};

export type EducationSourceTrace = {
  school?: FieldSourceTrace<string> | null;
  degree?: FieldSourceTrace<string> | null;
  major?: FieldSourceTrace<string> | null;
  startDate?: FieldSourceTrace<string> | null;
  endDate?: FieldSourceTrace<string> | null;
};

export type ResumeExtractionTraceResult = {
  fullName?: FieldSourceTrace<string> | null;
  email?: FieldSourceTrace<string> | null;
  phoneNumber?: FieldSourceTrace<string> | null;
  summary?: FieldSourceTrace<string> | null;
  skills?: Array<FieldSourceTrace<string>> | null;
  experiences?: ExperienceSourceTrace[] | null;
  educations?: EducationSourceTrace[] | null;
  rawText?: string | null;
};

/**
 * Cấu trúc các item đã review sau khi HR chỉnh sửa
 */
export type ReviewedExperienceItem = {
  company: string;
  position: string;
  startDate?: string;
  endDate?: string;
  description?: string;
};

export type ReviewedEducationItem = {
  school: string;
  degree?: string;
  major?: string;
  startDate?: string;
  endDate?: string;
};

/**
 * Response DTO của endpoint GET /api/v1/hr/jobs/{jobId}/applications/{applicationId}/parsed-resume
 */
export type ResumeReviewResponse = {
  id: number;
  version: number;
  fullName: string | null;
  email: string | null;
  phoneNumber: string | null;
  summary: string | null;
  skills: unknown[] | null;
  experiences: unknown[] | null;
  educations: unknown[] | null;
  extractionResult: ResumeExtractionTraceResult | null;
  reviewStatus: ReviewStatus;
  reviewedAt: string | null;
  matchingRecalculationJob?: MatchingRecalculationJobSummary | null;
};

/**
 * Request DTO của endpoint PATCH /api/v1/hr/jobs/{jobId}/applications/{applicationId}/parsed-resume
 */
export type ReviewParsedResumeRequest = {
  version: number;
  fullName: string | null;
  email: string | null;
  phoneNumber: string | null;
  summary: string | null;
  skills: string[];
  experiences: ReviewedExperienceItem[];
  educations: ReviewedEducationItem[];
};
