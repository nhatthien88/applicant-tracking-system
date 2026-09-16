import { describe, it, expect, vi, beforeEach } from "vitest";
import { getParsedResume, reviewParsedResume } from "../resume-service";
import * as apiModule from "../api";
import { ResumeReviewResponse, ReviewParsedResumeRequest } from "@/types/resume";

describe("services/resume-service - Resume Review", () => {
  const mockReviewResponse: ResumeReviewResponse = {
    id: 1,
    version: 1,
    fullName: "Nguyễn Văn A",
    email: "nguyenvana@example.com",
    phoneNumber: "0901234567",
    summary: "Senior Backend Developer",
    skills: ["Java", "Spring Boot"],
    experiences: [
      {
        company: "ABC Tech",
        position: "Backend Developer",
      },
    ],
    educations: [
      {
        school: "Đại học Bách Khoa",
        degree: "Kỹ sư",
        major: "CNTT",
      },
    ],
    extractionResult: {
      fullName: { value: "Nguyễn Văn A", confidence: 0.99 },
    },
    reviewStatus: "PENDING_REVIEW",
    reviewedAt: null,
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("getParsedResume", () => {
    it("gọi đúng endpoint GET /api/v1/hr/jobs/{jobId}/applications/{applicationId}/parsed-resume", async () => {
      const apiSpy = vi.spyOn(apiModule, "apiRequest").mockResolvedValue(mockReviewResponse);

      const res = await getParsedResume(101, 501);

      expect(apiSpy).toHaveBeenCalledWith("/api/v1/hr/jobs/101/applications/501/parsed-resume", {
        signal: undefined,
      });
      expect(res).toEqual(mockReviewResponse);
    });

    it("chuyển tiếp lỗi ApiRequestError khi API trả 404 hoặc 403", async () => {
      vi.spyOn(apiModule, "apiRequest").mockRejectedValue(
        new apiModule.ApiRequestError("NOT_FOUND", "Không tìm thấy", 404),
      );

      await expect(getParsedResume(101, 999)).rejects.toThrow("Không tìm thấy");
    });
  });

  describe("reviewParsedResume", () => {
    it("gọi đúng endpoint PATCH /api/v1/hr/jobs/{jobId}/applications/{applicationId}/parsed-resume với JSON body", async () => {
      const updatedResponse: ResumeReviewResponse = {
        ...mockReviewResponse,
        version: 2,
        reviewStatus: "REVIEWED",
        reviewedAt: "2026-09-07T10:00:00Z",
      };

      const apiSpy = vi.spyOn(apiModule, "apiRequest").mockResolvedValue(updatedResponse);

      const requestPayload: ReviewParsedResumeRequest = {
        version: 1,
        fullName: "Nguyễn Văn A",
        email: "nguyenvana@example.com",
        phoneNumber: "0901234567",
        summary: "Senior Backend Developer",
        skills: ["Java", "Spring Boot", "Docker"],
        experiences: [
          {
            company: "ABC Tech",
            position: "Senior Backend Developer",
          },
        ],
        educations: [
          {
            school: "Đại học Bách Khoa",
            degree: "Kỹ sư",
            major: "CNTT",
          },
        ],
      };

      const res = await reviewParsedResume(101, 501, requestPayload);

      expect(apiSpy).toHaveBeenCalledWith("/api/v1/hr/jobs/101/applications/501/parsed-resume", {
        method: "PATCH",
        body: JSON.stringify(requestPayload),
        signal: undefined,
      });
      expect(res.version).toBe(2);
      expect(res.reviewStatus).toBe("REVIEWED");
    });

    it("chuyển tiếp lỗi 409 Conflict khi xảy ra xung đột phiên bản", async () => {
      vi.spyOn(apiModule, "apiRequest").mockRejectedValue(
        new apiModule.ApiRequestError("CONFLICT", "Stale version", 409),
      );

      const requestPayload: ReviewParsedResumeRequest = {
        version: 1,
        fullName: "Nguyễn Văn A",
        email: null,
        phoneNumber: null,
        summary: null,
        skills: [],
        experiences: [],
        educations: [],
      };

      await expect(reviewParsedResume(101, 501, requestPayload)).rejects.toThrow("Stale version");
    });
  });
});
