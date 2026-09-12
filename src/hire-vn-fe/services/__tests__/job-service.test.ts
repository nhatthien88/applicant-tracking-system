import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getCandidateJobs,
  getCandidateJobById,
  getHrJobs,
  getHrJobById,
  createHrJob,
  updateHrJob,
  updateHrJobStatus,
} from "../job-service";
import * as api from "../api";
import { CreateJobRequest, JobResponse, UpdateJobRequest, UpdateJobStatusRequest } from "@/types/job";
import { PageResponse } from "@/types/api";

describe("services/job-service.ts", () => {
  const mockJob: JobResponse = {
    id: 101,
    hrId: 5,
    title: "Senior Java Backend Engineer",
    description: "Phát triển hệ thống microservices",
    requirements: "3+ năm kinh nghiệm Java, Spring Boot",
    benefits: "Lương cạnh tranh, bảo hiểm cao cấp",
    location: "Hà Nội",
    deadline: "2026-12-31",
    jobStatus: "OPEN",
    version: 1,
    createdAt: "2026-09-01T08:00:00Z",
    updatedAt: "2026-09-01T08:00:00Z",
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("getCandidateJobs", () => {
    it("gọi apiRequest với query 0-based phân trang chính xác", async () => {
      const mockPageResponse: PageResponse<JobResponse> = {
        data: [mockJob],
        page: 1,
        pageSize: 10,
        total: 1,
      };

      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockPageResponse);

      const result = await getCandidateJobs(0, 10);

      expect(spy).toHaveBeenCalledWith("/api/v1/candidate/jobs?page=0&size=10", {
        signal: undefined,
      });
      expect(result).toEqual(mockPageResponse);
      expect(result.data[0].jobStatus).toBe("OPEN");
    });
  });

  describe("getCandidateJobById", () => {
    it("gọi apiRequest tới /api/v1/candidate/jobs/:id", async () => {
      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockJob);

      const result = await getCandidateJobById(101);

      expect(spy).toHaveBeenCalledWith("/api/v1/candidate/jobs/101", {
        signal: undefined,
      });
      expect(result).toEqual(mockJob);
      expect(result.title).toBe("Senior Java Backend Engineer");
    });
  });

  describe("getHrJobs", () => {
    it("gọi apiRequest tới /api/v1/hr/jobs với query 0-based", async () => {
      const mockPageResponse: PageResponse<JobResponse> = {
        data: [mockJob],
        page: 1,
        pageSize: 10,
        total: 1,
      };

      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockPageResponse);

      const result = await getHrJobs(1, 10);

      expect(spy).toHaveBeenCalledWith("/api/v1/hr/jobs?page=1&size=10", {
        signal: undefined,
      });
      expect(result).toEqual(mockPageResponse);
    });
  });

  describe("getHrJobById", () => {
    it("gọi apiRequest tới /api/v1/hr/jobs/:id", async () => {
      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockJob);

      const result = await getHrJobById(101);

      expect(spy).toHaveBeenCalledWith("/api/v1/hr/jobs/101", {
        signal: undefined,
      });
      expect(result).toEqual(mockJob);
    });
  });

  describe("createHrJob", () => {
    it("gọi POST /api/v1/hr/jobs với request body chính xác", async () => {
      const createReq: CreateJobRequest = {
        title: "Frontend Lead",
        description: "Quản lý nhóm FE",
        requirements: "5 năm kinh nghiệm",
        benefits: "Thưởng dự án",
        location: "TP. Hồ Chí Minh",
        deadline: "2026-10-31",
      };

      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue({
        ...mockJob,
        ...createReq,
        id: 102,
        jobStatus: "DRAFT",
      });

      const result = await createHrJob(createReq);

      expect(spy).toHaveBeenCalledWith("/api/v1/hr/jobs", {
        method: "POST",
        body: createReq,
        signal: undefined,
      });
      expect(result.id).toBe(102);
      expect(result.title).toBe("Frontend Lead");
    });
  });

  describe("updateHrJob", () => {
    it("gọi PUT /api/v1/hr/jobs/:id với request body chứa version", async () => {
      const updateReq: UpdateJobRequest = {
        title: "Senior Java Backend Engineer (Updated)",
        description: "Mô tả mới",
        requirements: "Yêu cầu mới",
        benefits: "Quyền lợi mới",
        location: "Đà Nẵng",
        deadline: "2026-11-30",
        version: 1,
      };

      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue({
        ...mockJob,
        ...updateReq,
        version: 2,
      });

      const result = await updateHrJob(101, updateReq);

      expect(spy).toHaveBeenCalledWith("/api/v1/hr/jobs/101", {
        method: "PUT",
        body: updateReq,
        signal: undefined,
      });
      expect(result.version).toBe(2);
      expect(result.title).toBe("Senior Java Backend Engineer (Updated)");
    });
  });

  describe("updateHrJobStatus", () => {
    it("gọi PATCH /api/v1/hr/jobs/:id/status với request body chứa status và version", async () => {
      const statusReq: UpdateJobStatusRequest = {
        status: "OPEN",
        version: 1,
      };

      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue({
        ...mockJob,
        jobStatus: "OPEN",
        version: 2,
      });

      const result = await updateHrJobStatus(101, statusReq);

      expect(spy).toHaveBeenCalledWith("/api/v1/hr/jobs/101/status", {
        method: "PATCH",
        body: statusReq,
        signal: undefined,
      });
      expect(result.jobStatus).toBe("OPEN");
      expect(result.version).toBe(2);
    });
  });
});
