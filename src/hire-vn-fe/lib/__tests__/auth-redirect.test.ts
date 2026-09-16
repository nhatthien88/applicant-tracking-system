import { describe, it, expect } from "vitest";
import {
  createLoginRedirectUrl,
  getDefaultRouteForRole,
  isAllowedPathForRole,
  getSafeRedirectUrl,
} from "../auth-redirect";

describe("lib/auth-redirect.ts", () => {
  describe("createLoginRedirectUrl", () => {
    it("tạo URL /login kèm param redirect được encode", () => {
      expect(createLoginRedirectUrl("/jobs/12")).toBe("/login?redirect=%2Fjobs%2F12");
      expect(createLoginRedirectUrl("/candidate/resumes")).toBe("/login?redirect=%2Fcandidate%2Fresumes");
      expect(createLoginRedirectUrl("/hr/jobs/101/matches")).toBe("/login?redirect=%2Fhr%2Fjobs%2F101%2Fmatches");
    });

    it("fallback về /login khi redirectPath không hợp lệ hoặc rỗng", () => {
      expect(createLoginRedirectUrl("")).toBe("/login");
      expect(createLoginRedirectUrl("https://evil.com")).toBe("/login");
      expect(createLoginRedirectUrl("//evil.com")).toBe("/login");
      expect(createLoginRedirectUrl("/\\evil.com")).toBe("/login");
    });
  });

  describe("getDefaultRouteForRole", () => {
    it("trả về đường dẫn mặc định đúng cho từng vai trò", () => {
      expect(getDefaultRouteForRole("CANDIDATE")).toBe("/jobs");
      expect(getDefaultRouteForRole("HR")).toBe("/hr/jobs");
      expect(getDefaultRouteForRole("ADMIN")).toBe("/admin/users");
      expect(getDefaultRouteForRole("INTERVIEWER")).toBe("/jobs");
    });
  });

  describe("isAllowedPathForRole", () => {
    it("cho phép mọi vai trò truy cập các trang công khai", () => {
      expect(isAllowedPathForRole("CANDIDATE", "/jobs")).toBe(true);
      expect(isAllowedPathForRole("CANDIDATE", "/jobs/101")).toBe(true);
      expect(isAllowedPathForRole("HR", "/jobs")).toBe(true);
      expect(isAllowedPathForRole("ADMIN", "/jobs/101")).toBe(true);
    });

    it("cho phép CANDIDATE truy cập /candidate/* nhưng chặn /hr/* và /admin/*", () => {
      expect(isAllowedPathForRole("CANDIDATE", "/candidate/resumes")).toBe(true);
      expect(isAllowedPathForRole("CANDIDATE", "/candidate/applications/501")).toBe(true);
      expect(isAllowedPathForRole("CANDIDATE", "/hr/jobs")).toBe(false);
      expect(isAllowedPathForRole("CANDIDATE", "/admin/users")).toBe(false);
    });

    it("cho phép HR truy cập /hr/* nhưng chặn /candidate/* và /admin/*", () => {
      expect(isAllowedPathForRole("HR", "/hr/jobs")).toBe(true);
      expect(isAllowedPathForRole("HR", "/hr/jobs/101/applications")).toBe(true);
      expect(isAllowedPathForRole("HR", "/candidate/resumes")).toBe(false);
      expect(isAllowedPathForRole("HR", "/admin/users")).toBe(false);
    });

    it("cho phép ADMIN truy cập /admin/* nhưng chặn /candidate/*", () => {
      expect(isAllowedPathForRole("ADMIN", "/admin/users")).toBe(true);
      expect(isAllowedPathForRole("ADMIN", "/candidate/resumes")).toBe(false);
    });
  });

  describe("getSafeRedirectUrl", () => {
    it("quay lại đúng trang /jobs/12 hoặc /candidate/resumes khi role là CANDIDATE", () => {
      expect(getSafeRedirectUrl("/jobs/12", "CANDIDATE")).toBe("/jobs/12");
      expect(getSafeRedirectUrl("/candidate/resumes", "CANDIDATE")).toBe("/candidate/resumes");
    });

    it("quay lại đúng trang /hr/jobs/101 khi role là HR", () => {
      expect(getSafeRedirectUrl("/hr/jobs/101", "HR")).toBe("/hr/jobs/101");
    });

    it("quay lại đúng trang /admin/users khi role là ADMIN", () => {
      expect(getSafeRedirectUrl("/admin/users", "ADMIN")).toBe("/admin/users");
    });

    it("chặn chuyển hướng sai quyền và fallback về trang mặc định của role", () => {
      // CANDIDATE bị chặn vào /hr/jobs -> fallback về /jobs
      expect(getSafeRedirectUrl("/hr/jobs", "CANDIDATE")).toBe("/jobs");
      // HR bị chặn vào /candidate/applications -> fallback về /hr/jobs
      expect(getSafeRedirectUrl("/candidate/applications", "HR")).toBe("/hr/jobs");
      // CANDIDATE bị chặn vào /admin/users -> fallback về /jobs
      expect(getSafeRedirectUrl("/admin/users", "CANDIDATE")).toBe("/jobs");
    });

    it("chặn Open Redirect (link ngoài, domain protocol relative) và fallback về default route", () => {
      expect(getSafeRedirectUrl("https://evil.com/phishing", "CANDIDATE")).toBe("/jobs");
      expect(getSafeRedirectUrl("http://evil.com", "HR")).toBe("/hr/jobs");
      expect(getSafeRedirectUrl("//evil.com/steal-token", "CANDIDATE")).toBe("/jobs");
      expect(getSafeRedirectUrl("/\\evil.com", "CANDIDATE")).toBe("/jobs");
      expect(getSafeRedirectUrl("javascript:alert(1)", "CANDIDATE")).toBe("/jobs");
    });

    it("chặn redirect vòng về chính /login hoặc /register", () => {
      expect(getSafeRedirectUrl("/login", "CANDIDATE")).toBe("/jobs");
      expect(getSafeRedirectUrl("/login?redirect=/candidate/resumes", "CANDIDATE")).toBe("/jobs");
      expect(getSafeRedirectUrl("/register", "HR")).toBe("/hr/jobs");
    });

    it("fallback về trang mặc định theo role khi param rỗng hoặc null", () => {
      expect(getSafeRedirectUrl(null, "CANDIDATE")).toBe("/jobs");
      expect(getSafeRedirectUrl(undefined, "HR")).toBe("/hr/jobs");
      expect(getSafeRedirectUrl("", "ADMIN")).toBe("/admin/users");
    });
  });
});
