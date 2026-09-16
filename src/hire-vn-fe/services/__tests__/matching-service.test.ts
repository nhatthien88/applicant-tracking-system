import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getMatchingConfig,
  updateMatchingConfig,
  triggerRecalculateMatches,
  getRecalculationJobStatus,
  getJobMatches,
} from "../matching-service";
import * as api from "../api";
import {
  MatchingConfigResponse,
  UpdateMatchingConfigRequest,
  MatchingRecalculationJobResponse,
  MatchResultResponse,
} from "@/types/matching";
import { PageResponse } from "@/types/api";

describe("services/matching-service.ts", () => {
  const mockConfig: MatchingConfigResponse = {
    version: 1,
    skillsWeight: 50,
    experienceWeight: 30,
    educationWeight: 20,
    strongThreshold: 80,
    potentialThreshold: 60,
  };

  const mockJobResponse: MatchingRecalculationJobResponse = {
    id: 12,
    jobId: 101,
    status: "PROCESSING",
    eligibleApplicationCount: 5,
    recalculatedCount: 2,
    startedAt: "2026-09-07T08:00:00Z",
    completedAt: null,
    errorCode: null,
  };

  const mockMatchResult: MatchResultResponse = {
    rank: 1,
    applicationId: 501,
    candidateId: 10,
    candidateFullName: "Nguyễn Văn A",
    overallScore: 92,
    skillsScore: 95,
    experienceScore: 90,
    educationScore: 85,
    matchCategory: "STRONG_MATCH",
    matchedSkills: ["Java", "Spring Boot", "PostgreSQL"],
    missingSkills: ["Docker"],
    explanation: {
      semanticSimilarityScore: 0.94,
      scoringVersion: "v1.2",
      reviewedResumeRequired: true,
      automaticDecisionMade: false,
    },
    calculatedAt: "2026-09-07T08:05:00Z",
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("getMatchingConfig", () => {
    it("gọi GET /api/v1/hr/jobs/:jobId/matches/config", async () => {
      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockConfig);

      const result = await getMatchingConfig(101);

      expect(spy).toHaveBeenCalledWith("/api/v1/hr/jobs/101/matches/config", {
        method: "GET",
        signal: undefined,
      });
      expect(result).toEqual(mockConfig);
    });
  });

  describe("updateMatchingConfig", () => {
    it("gọi PATCH /api/v1/hr/jobs/:jobId/matches/config với payload và version", async () => {
      const updateData: UpdateMatchingConfigRequest = {
        version: 1,
        skillsWeight: 60,
        experienceWeight: 25,
        educationWeight: 15,
        strongThreshold: 85,
        potentialThreshold: 65,
      };

      const updatedConfig: MatchingConfigResponse = {
        ...mockConfig,
        ...updateData,
        version: 2,
      };

      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(updatedConfig);

      const result = await updateMatchingConfig(101, updateData);

      expect(spy).toHaveBeenCalledWith("/api/v1/hr/jobs/101/matches/config", {
        method: "PATCH",
        body: updateData,
        signal: undefined,
      });
      expect(result).toEqual(updatedConfig);
    });
  });

  describe("triggerRecalculateMatches", () => {
    it("gọi POST /api/v1/hr/jobs/:jobId/matches/recalculate", async () => {
      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockJobResponse);

      const result = await triggerRecalculateMatches(101);

      expect(spy).toHaveBeenCalledWith("/api/v1/hr/jobs/101/matches/recalculate", {
        method: "POST",
        signal: undefined,
      });
      expect(result).toEqual(mockJobResponse);
    });
  });

  describe("getRecalculationJobStatus", () => {
    it("gọi GET /api/v1/hr/jobs/:jobId/matches/recalculate/:recalculationJobId", async () => {
      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockJobResponse);

      const result = await getRecalculationJobStatus(101, 12);

      expect(spy).toHaveBeenCalledWith("/api/v1/hr/jobs/101/matches/recalculate/12", {
        method: "GET",
        signal: undefined,
      });
      expect(result).toEqual(mockJobResponse);
    });
  });

  describe("getJobMatches", () => {
    it("gọi GET /api/v1/hr/jobs/:jobId/matches với query page 0-based", async () => {
      const mockPageResponse: PageResponse<MatchResultResponse> = {
        data: [mockMatchResult],
        page: 1,
        pageSize: 10,
        total: 1,
      };

      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockPageResponse);

      const result = await getJobMatches(101, 0, 10);

      expect(spy).toHaveBeenCalledWith("/api/v1/hr/jobs/101/matches?page=0&size=10", {
        method: "GET",
        signal: undefined,
      });
      expect(result).toEqual(mockPageResponse);
    });
  });
});
