import { describe, it, expect } from "vitest";
import { extractValueString, extractArray, normalizeResumeDataForForm } from "../resume-normalizer";
import { ResumeReviewResponse } from "@/types/resume";

describe("lib/resume-normalizer", () => {
  describe("extractValueString", () => {
    it("trả về chuỗi rỗng khi giá trị là null hoặc undefined", () => {
      expect(extractValueString(null)).toBe("");
      expect(extractValueString(undefined)).toBe("");
    });

    it("trả về chuỗi trimmed khi giá trị là string", () => {
      expect(extractValueString("  Java Developer  ")).toBe("Java Developer");
    });

    it("trích xuất trường value khi giá trị là trace object", () => {
      expect(
        extractValueString({
          value: "Senior Backend Engineer",
          confidence: 0.95,
          sourceText: "Backend Engineer 5 years",
        }),
      ).toBe("Senior Backend Engineer");
    });

    it("xử lý trace object có value rỗng hoặc null an toàn", () => {
      expect(extractValueString({ value: null, confidence: 0.3 })).toBe("");
      expect(extractValueString({ value: "   " })).toBe("");
    });
  });

  describe("extractArray", () => {
    it("trả về mảng rỗng khi giá trị là null hoặc undefined", () => {
      expect(extractArray(null)).toEqual([]);
      expect(extractArray(undefined)).toEqual([]);
    });

    it("trả về mảng gốc khi giá trị là Array", () => {
      expect(extractArray(["Java", "Go"])).toEqual(["Java", "Go"]);
    });

    it("trích xuất mảng từ object có trường value", () => {
      expect(extractArray({ value: ["React", "Vue"] })).toEqual(["React", "Vue"]);
      expect(extractArray({ value: { value: ["Next.js"] } })).toEqual(["Next.js"]);
    });

    it("trích xuất mảng từ chuỗi phân tách bởi dấu phẩy", () => {
      expect(extractArray("Java, Spring Boot, PostgreSQL")).toEqual(["Java", "Spring Boot", "PostgreSQL"]);
      expect(extractArray({ value: "Python, FastAPI" })).toEqual(["Python", "FastAPI"]);
    });
  });

  describe("normalizeResumeDataForForm", () => {
    it("trả về form data rỗng khi response là null hoặc undefined", () => {
      const res = normalizeResumeDataForForm(null);
      expect(res).toEqual({
        fullName: "",
        email: "",
        phoneNumber: "",
        summary: "",
        skills: [],
        experiences: [],
        educations: [],
      });
    });

    it("chuẩn hóa an toàn khi skills, experiences, educations là object { value: [...] }", () => {
      const wrappedResponse = {
        id: 1,
        version: 1,
        fullName: { value: "Lê Văn C" },
        skills: { value: ["Docker", "Kubernetes"] },
        experiences: {
          value: [
            {
              company: { value: "DevOps VN" },
              position: { value: "DevOps Engineer" },
            },
          ],
        },
        educations: {
          value: [
            {
              school: { value: "Đại học Bách Khoa" },
              degree: { value: "Kỹ sư" },
            },
          ],
        },
        reviewStatus: "PENDING_REVIEW",
      } as unknown as ResumeReviewResponse;

      const normalized = normalizeResumeDataForForm(wrappedResponse);
      expect(normalized.fullName).toBe("Lê Văn C");
      expect(normalized.skills).toEqual(["Docker", "Kubernetes"]);
      expect(normalized.experiences[0].company).toBe("DevOps VN");
      expect(normalized.educations[0].school).toBe("Đại học Bách Khoa");
    });

    it("chuẩn hóa chính xác response AI chưa review chứa các trace object", () => {
      const unreviewedResponse: ResumeReviewResponse = {
        id: 1,
        version: 1,
        fullName: "Nguyễn Văn A",
        email: "nguyenvana@example.com",
        phoneNumber: "0901234567",
        summary: "Kỹ sư phần mềm 5 năm kinh nghiệm",
        skills: [
          { value: "Java", confidence: 0.99, sourceText: "Java 17, Spring" },
          { value: "Spring Boot", confidence: 0.95, sourceText: "Spring Boot 3" },
          { value: "PostgreSQL", confidence: 0.88, sourceText: "Postgres DB" },
        ],
        experiences: [
          {
            company: { value: "Công ty ABC", confidence: 0.95, sourceText: "Công ty ABC (2020-2023)" },
            position: { value: "Senior Backend Developer", confidence: 0.92 },
            startDate: { value: "2020-01-01" },
            endDate: { value: "2023-01-01" },
            description: { value: "Phát triển hệ thống microservices" },
          },
        ],
        educations: [
          {
            school: { value: "Đại học Bách Khoa", confidence: 0.99 },
            degree: { value: "Kỹ sư", confidence: 0.95 },
            major: { value: "Công nghệ thông tin", confidence: 0.95 },
            startDate: { value: "2015-09-01" },
            endDate: { value: "2020-06-30" },
          },
        ],
        extractionResult: {
          fullName: { value: "Nguyễn Văn A", confidence: 0.99 },
        },
        reviewStatus: "PENDING_REVIEW",
        reviewedAt: null,
      };

      const normalized = normalizeResumeDataForForm(unreviewedResponse);

      expect(normalized.fullName).toBe("Nguyễn Văn A");
      expect(normalized.email).toBe("nguyenvana@example.com");
      expect(normalized.skills).toEqual(["Java", "Spring Boot", "PostgreSQL"]);
      expect(normalized.experiences).toHaveLength(1);
      expect(normalized.experiences[0]).toEqual({
        company: "Công ty ABC",
        position: "Senior Backend Developer",
        startDate: "2020-01-01",
        endDate: "2023-01-01",
        description: "Phát triển hệ thống microservices",
      });
      expect(normalized.educations).toHaveLength(1);
      expect(normalized.educations[0]).toEqual({
        school: "Đại học Bách Khoa",
        degree: "Kỹ sư",
        major: "Công nghệ thông tin",
        startDate: "2015-09-01",
        endDate: "2020-06-30",
      });
    });

    it("chuẩn hóa chính xác response đã qua HR review chứa dữ liệu thuần", () => {
      const reviewedResponse: ResumeReviewResponse = {
        id: 1,
        version: 2,
        fullName: "Trần Văn B",
        email: "tranvanb@example.com",
        phoneNumber: "0912345678",
        summary: "Fullstack Developer",
        skills: ["React", "TypeScript", "Node.js"],
        experiences: [
          {
            company: "FPT Software",
            position: "Team Lead",
            startDate: "2022-01-01",
            endDate: "2024-01-01",
            description: "Quản lý đội ngũ 8 kỹ sư",
          },
        ],
        educations: [
          {
            school: "Đại học CNTT",
            degree: "Cử nhân",
            major: "Kỹ thuật phần mềm",
            startDate: "2017-09-01",
            endDate: "2021-06-30",
          },
        ],
        extractionResult: null,
        reviewStatus: "REVIEWED",
        reviewedAt: "2026-09-07T10:00:00Z",
      };

      const normalized = normalizeResumeDataForForm(reviewedResponse);

      expect(normalized.fullName).toBe("Trần Văn B");
      expect(normalized.skills).toEqual(["React", "TypeScript", "Node.js"]);
      expect(normalized.experiences[0].company).toBe("FPT Software");
      expect(normalized.educations[0].major).toBe("Kỹ thuật phần mềm");
    });
  });
});
