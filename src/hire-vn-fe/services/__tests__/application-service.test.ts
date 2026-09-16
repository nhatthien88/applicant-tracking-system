import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getCandidateApplications,
  getCandidateApplicationById,
  applyCandidateJob,
  getHrApplicationsByJob,
  getHrApplicationById,
  updateHrApplicationStatus,
  getHrApplicationStatusHistory,
  getApplicationResumePdf,
} from "../application-service";
import * as api from "../api";
import {
  ApplicationDetailResponse,
  CandidateApplicationSummaryResponse,
  HrApplicationSummaryResponse,
} from "@/types/application";
import { PageResponse } from "@/types/api";

describe("services/application-service.ts", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("getCandidateApplications", () => {
    it("gửi GET request tới /api/v1/candidate/applications với params phân trang mặc định", async () => {
      const mockSummary: CandidateApplicationSummaryResponse = {
        id: 501,
        job: { id: 101, title: "Senior Java Backend Engineer" },
        resumeId: 201,
        resumeFileName: "CV_NguyenVanA.pdf",
        status: "PENDING",
        createdAt: "2026-09-07T08:00:00Z",
        updatedAt: "2026-09-07T08:00:00Z",
      };

      const mockResponse: PageResponse<CandidateApplicationSummaryResponse> = {
        data: [mockSummary],
        page: 1,
        pageSize: 10,
        total: 1,
      };

      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockResponse);

      const result = await getCandidateApplications(0, 10);

      expect(spy).toHaveBeenCalledWith("/api/v1/candidate/applications?page=0&size=10", {
        method: "GET",
        signal: undefined,
      });
      expect(result.data).toHaveLength(1);
      expect(result.data[0].job.title).toBe("Senior Java Backend Engineer");
      expect(result.data[0].resumeFileName).toBe("CV_NguyenVanA.pdf");
      expect(result.data[0].status).toBe("PENDING");
    });

    it("gửi GET request với tham số trang tùy chỉnh (page=2, size=5)", async () => {
      const mockResponse: PageResponse<CandidateApplicationSummaryResponse> = {
        data: [],
        page: 3,
        pageSize: 5,
        total: 12,
      };

      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockResponse);

      await getCandidateApplications(2, 5);

      expect(spy).toHaveBeenCalledWith("/api/v1/candidate/applications?page=2&size=5", {
        method: "GET",
        signal: undefined,
      });
    });
  });

  describe("getCandidateApplicationById", () => {
    it("gửi GET request tới /api/v1/candidate/applications/:applicationId và trả về ApplicationDetailResponse", async () => {
      const mockDetail: ApplicationDetailResponse = {
        id: 501,
        job: { id: 101, title: "Senior Java Backend Engineer" },
        candidate: {
          id: 10,
          fullName: "Nguyễn Văn A",
          email: "candidate@example.com",
          phoneNumber: "0901234567",
          location: "Hà Nội",
        },
        resume: {
          id: 201,
          fileName: "CV_NguyenVanA.pdf",
          parsingStatus: "SUCCESS",
          parsedResume: {
            summary: "Lập trình viên Java 5 năm kinh nghiệm",
            skills: ["Java", "Spring Boot", "PostgreSQL"],
          },
        },
        status: "PENDING",
        reviewedAt: null,
        createdAt: "2026-09-07T08:00:00Z",
        updatedAt: "2026-09-07T08:00:00Z",
      };

      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockDetail);

      const result = await getCandidateApplicationById(501);

      expect(spy).toHaveBeenCalledWith("/api/v1/candidate/applications/501", {
        method: "GET",
        signal: undefined,
      });
      expect(result.id).toBe(501);
      expect(result.candidate.fullName).toBe("Nguyễn Văn A");
      expect(result.resume.fileName).toBe("CV_NguyenVanA.pdf");
      expect(result.resume.parsedResume?.skills).toContain("Java");
    });
  });

  describe("applyCandidateJob", () => {
    it("gửi POST request tới /api/v1/candidate/jobs/:jobId/applications với body { resumeId }", async () => {
      const mockResponse: ApplicationDetailResponse = {
        id: 501,
        job: {
          id: 101,
          title: "Senior Java Backend Engineer",
        },
        candidate: {
          id: 10,
          fullName: "Nguyễn Văn A",
          email: "candidate@example.com",
          phoneNumber: "0901234567",
          location: "Hà Nội",
        },
        resume: {
          id: 201,
          fileName: "CV_NguyenVanA.pdf",
          parsingStatus: "SUCCESS",
          parsedResume: {
            skills: ["Java", "Spring Boot"],
          },
        },
        status: "PENDING",
        reviewedAt: null,
        createdAt: "2026-09-07T08:00:00Z",
        updatedAt: "2026-09-07T08:00:00Z",
      };

      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockResponse);

      const result = await applyCandidateJob(101, { resumeId: 201 });

      expect(spy).toHaveBeenCalledWith(
        "/api/v1/candidate/jobs/101/applications",
        expect.objectContaining({
          method: "POST",
          body: { resumeId: 201 },
        }),
      );
      expect(result).toEqual(mockResponse);
      expect(result.status).toBe("PENDING");
      expect(result.candidate.location).toBe("Hà Nội");
      expect(result.job.title).toBe("Senior Java Backend Engineer");
      expect(result.resume.fileName).toBe("CV_NguyenVanA.pdf");
    });
  });

  describe("getHrApplicationsByJob", () => {
    it("gửi GET request tới /api/v1/hr/jobs/:jobId/applications với phân trang 0-based", async () => {
      const mockHrSummary: HrApplicationSummaryResponse = {
        id: 501,
        candidateId: 10,
        candidateFullName: "Nguyễn Văn A",
        candidateEmail: "candidate@example.com",
        resumeId: 201,
        resumeFileName: "CV_NguyenVanA.pdf",
        status: "PENDING",
        createdAt: "2026-09-07T08:00:00Z",
      };

      const mockResponse: PageResponse<HrApplicationSummaryResponse> = {
        data: [mockHrSummary],
        page: 1,
        pageSize: 10,
        total: 1,
      };

      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockResponse);

      const result = await getHrApplicationsByJob(101, 0, 10);

      expect(spy).toHaveBeenCalledWith("/api/v1/hr/jobs/101/applications?page=0&size=10", {
        method: "GET",
        signal: undefined,
      });
      expect(result.data).toHaveLength(1);
      expect(result.data[0].candidateFullName).toBe("Nguyễn Văn A");
      expect(result.data[0].candidateEmail).toBe("candidate@example.com");
      expect(result.data[0].resumeFileName).toBe("CV_NguyenVanA.pdf");
      expect(result.data[0].status).toBe("PENDING");
    });
  });

  describe("getHrApplicationById", () => {
    it("gửi GET request tới /api/v1/hr/jobs/:jobId/applications/:applicationId", async () => {
      const mockDetail: ApplicationDetailResponse = {
        id: 501,
        job: { id: 101, title: "Senior Java Backend Engineer" },
        candidate: {
          id: 10,
          fullName: "Nguyễn Văn A",
          email: "candidate@example.com",
          phoneNumber: "0901234567",
          location: "Hà Nội",
        },
        resume: {
          id: 201,
          fileName: "CV_NguyenVanA.pdf",
          parsingStatus: "SUCCESS",
        },
        status: "PENDING",
        reviewedAt: null,
        createdAt: "2026-09-07T08:00:00Z",
        updatedAt: "2026-09-07T08:00:00Z",
      };

      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockDetail);

      const result = await getHrApplicationById(101, 501);

      expect(spy).toHaveBeenCalledWith("/api/v1/hr/jobs/101/applications/501", {
        method: "GET",
        signal: undefined,
      });
      expect(result.id).toBe(501);
      expect(result.job.id).toBe(101);
      expect(result.candidate.fullName).toBe("Nguyễn Văn A");
    });
  });

  describe("updateHrApplicationStatus", () => {
    it("gửi PATCH request tới /api/v1/hr/jobs/:jobId/applications/:applicationId/status với { status } và trả về raw enum", async () => {
      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue("ACCEPTED");

      const result = await updateHrApplicationStatus(101, 501, "ACCEPTED");

      expect(spy).toHaveBeenCalledWith("/api/v1/hr/jobs/101/applications/501/status", {
        method: "PATCH",
        body: { status: "ACCEPTED" },
        signal: undefined,
      });
      expect(result).toBe("ACCEPTED");
    });

    it("gửi PATCH request với status REJECTED thành công", async () => {
      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue("REJECTED");

      const result = await updateHrApplicationStatus(101, 501, "REJECTED");

      expect(spy).toHaveBeenCalledWith("/api/v1/hr/jobs/101/applications/501/status", {
        method: "PATCH",
        body: { status: "REJECTED" },
        signal: undefined,
      });
      expect(result).toBe("REJECTED");
    });
  });

  describe("getHrApplicationStatusHistory", () => {
    it("gửi GET request tới /api/v1/hr/jobs/:jobId/applications/:applicationId/status-history với phân trang 0-based", async () => {
      const mockHistory = [
        {
          id: 1,
          fromStatus: "PENDING" as const,
          toStatus: "ACCEPTED" as const,
          changedByUserId: 42,
          changedAt: "2026-09-07T10:30:00Z",
        },
      ];

      const mockResponse = {
        data: mockHistory,
        page: 1,
        pageSize: 10,
        total: 1,
      };

      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockResponse);

      const result = await getHrApplicationStatusHistory(101, 501, 0, 10);

      expect(spy).toHaveBeenCalledWith("/api/v1/hr/jobs/101/applications/501/status-history?page=0&size=10", {
        method: "GET",
        signal: undefined,
      });
      expect(result.data).toHaveLength(1);
      expect(result.data[0].fromStatus).toBe("PENDING");
      expect(result.data[0].toStatus).toBe("ACCEPTED");
      expect(result.data[0].changedByUserId).toBe(42);
    });
  });

  describe("getApplicationResumePdf", () => {
    it("gửi GET request tới /api/v1/hr/jobs/:jobId/applications/:applicationId/resume với responseType là blob", async () => {
      const mockBlob = new Blob(["%PDF-1.4 mock pdf content"], { type: "application/pdf" });
      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockBlob);

      const result = await getApplicationResumePdf(101, 501);

      expect(spy).toHaveBeenCalledWith("/api/v1/hr/jobs/101/applications/501/resume", {
        method: "GET",
        responseType: "blob",
        signal: undefined,
      });
      expect(result).toBe(mockBlob);
    });

    it("truyền abort signal nếu được cung cấp", async () => {
      const mockBlob = new Blob(["%PDF-1.4 mock content"], { type: "application/pdf" });
      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockBlob);
      const controller = new AbortController();

      const result = await getApplicationResumePdf(101, 501, controller.signal);

      expect(spy).toHaveBeenCalledWith("/api/v1/hr/jobs/101/applications/501/resume", {
        method: "GET",
        responseType: "blob",
        signal: controller.signal,
      });
      expect(result).toBe(mockBlob);
    });
  });
});
