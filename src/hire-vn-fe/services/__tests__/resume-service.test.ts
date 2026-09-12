import { describe, it, expect, vi, beforeEach } from "vitest";
import { getResumes, uploadResume, deleteResume, retryResumeParsing } from "../resume-service";
import * as api from "../api";
import { ResumeResponse } from "@/types/resume";
import { PageResponse } from "@/types/api";

describe("services/resume-service.ts", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("getResumes", () => {
    it("gọi apiRequest và trả về PageResponse<ResumeResponse>", async () => {
      const mockPageResponse: PageResponse<ResumeResponse> = {
        data: [
          {
            id: 1,
            candidateId: 10,
            filePath: "/storage/cv1.pdf",
            fileName: "CV_NguyenVanA.pdf",
            fileType: "application/pdf",
            fileSize: 102400,
            parsingStatus: "SUCCESS",
            createdAt: "2026-09-07T08:00:00Z",
            updatedAt: "2026-09-07T08:05:00Z",
          },
        ],
        page: 1,
        pageSize: 10,
        total: 1,
      };

      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockPageResponse);

      const result = await getResumes();
      expect(spy).toHaveBeenCalledWith("/api/v1/candidate/resumes", { signal: undefined });
      expect(result).toEqual(mockPageResponse);
      expect(result.data).toHaveLength(1);
      expect(result.data[0].fileName).toBe("CV_NguyenVanA.pdf");
    });
  });

  describe("uploadResume", () => {
    it("gửi file qua FormData và trả về ResumeResponse", async () => {
      const mockResume: ResumeResponse = {
        id: 3,
        candidateId: 10,
        filePath: "/storage/cv3.pdf",
        fileName: "test.pdf",
        fileType: "application/pdf",
        fileSize: 50000,
        parsingStatus: "PENDING",
        createdAt: "2026-09-07T08:00:00Z",
        updatedAt: "2026-09-07T08:00:00Z",
      };

      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockResume);

      const file = new File(["dummy pdf content"], "test.pdf", { type: "application/pdf" });
      const result = await uploadResume(file);

      expect(spy).toHaveBeenCalledWith(
        "/api/v1/candidate/resumes",
        expect.objectContaining({
          method: "POST",
          body: expect.any(FormData),
        }),
      );
      expect(result).toEqual(mockResume);
    });
  });

  describe("deleteResume", () => {
    it("gọi DELETE tới endpoint /api/v1/candidate/resumes/:id", async () => {
      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(undefined);

      await deleteResume(5);

      expect(spy).toHaveBeenCalledWith(
        "/api/v1/candidate/resumes/5",
        expect.objectContaining({
          method: "DELETE",
        }),
      );
    });
  });

  describe("retryResumeParsing", () => {
    it("gọi POST tới endpoint /api/v1/candidate/resumes/:id/parse/retry và trả về ResumeResponse mới", async () => {
      const mockUpdatedResume: ResumeResponse = {
        id: 12,
        candidateId: 5,
        filePath: "resumes/5/example.pdf",
        fileName: "example.pdf",
        fileType: "PDF",
        fileSize: 123456,
        parsingStatus: "PENDING",
        createdAt: "2026-09-12T08:00:00Z",
        updatedAt: "2026-09-12T08:05:00Z",
      };

      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockUpdatedResume);

      const result = await retryResumeParsing(12);

      expect(spy).toHaveBeenCalledWith("/api/v1/candidate/resumes/12/parse/retry", {
        method: "POST",
        signal: undefined,
      });
      expect(result).toEqual(mockUpdatedResume);
      expect(result.parsingStatus).toBe("PENDING");
    });
  });
});
