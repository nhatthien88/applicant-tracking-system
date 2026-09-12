import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { apiRequest, ApiRequestError, registerUnauthorizedHandler } from "../api";
import * as authStorage from "@/lib/auth-storage";

describe("services/api.ts", () => {
  const originalEnv = process.env.NEXT_PUBLIC_API_URL;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:8080";
    vi.restoreAllMocks();
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_API_URL = originalEnv;
    registerUnauthorizedHandler(null);
  });

  it("gửi request GET và parse JSON thành công", async () => {
    const mockData = { id: 1, title: "Software Engineer" };
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockData,
    });

    const result = await apiRequest("/api/v1/jobs");

    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:8080/api/v1/jobs",
      expect.objectContaining({
        method: "GET",
      }),
    );
    expect(result).toEqual(mockData);
  });

  it("xử lý response 204 No Content trả về undefined", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
    });

    const result = await apiRequest("/api/v1/candidate/resumes/1", { method: "DELETE" });
    expect(result).toBeUndefined();
  });

  it("gắn Authorization header khi có token truyền vào", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true }),
    });

    await apiRequest("/api/v1/protected", { token: "custom-token-123" });

    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:8080/api/v1/protected",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer custom-token-123",
        }),
      }),
    );
  });

  it("gắn Authorization header từ storage khi không truyền token rõ ràng", async () => {
    vi.spyOn(authStorage, "getStoredToken").mockReturnValue("stored-token-456");

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true }),
    });

    await apiRequest("/api/v1/profile");

    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:8080/api/v1/profile",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer stored-token-456",
        }),
      }),
    );
  });

  it("không gán Content-Type application/json khi body là FormData", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ id: 10 }),
    });

    const formData = new FormData();
    formData.append("file", new Blob(["test"], { type: "application/pdf" }), "cv.pdf");

    await apiRequest("/api/v1/candidate/resumes", {
      method: "POST",
      body: formData,
    });

    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:8080/api/v1/candidate/resumes",
      expect.objectContaining({
        method: "POST",
        body: formData,
        headers: expect.not.objectContaining({
          "Content-Type": "application/json",
        }),
      }),
    );
  });

  it("chuẩn hóa BackendErrorResponse thành ApiRequestError", async () => {
    const backendError = {
      status: 400,
      error: {
        code: "VALIDATION_FAILED",
        message: "Dữ liệu không hợp lệ",
        details: [{ field: "email", issue: "Email đã tồn tại" }],
      },
      path: "/api/v1/auth/register",
      timestamp: "2026-09-07T10:00:00Z",
    };

    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      statusText: "Bad Request",
      json: async () => backendError,
    });

    await expect(apiRequest("/api/v1/auth/register", { method: "POST" })).rejects.toMatchObject({
      code: "VALIDATION_FAILED",
      message: "Dữ liệu không hợp lệ",
      status: 400,
      details: [{ field: "email", issue: "Email đã tồn tại" }],
    });
  });

  it("gọi unauthorizedHandler khi nhận mã lỗi 401 và request có token", async () => {
    const handler = vi.fn();
    registerUnauthorizedHandler(handler);

    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: "Unauthorized",
      json: async () => ({
        status: 401,
        error: { code: "UNAUTHORIZED", message: "Token hết hạn" },
      }),
    });

    await expect(apiRequest("/api/v1/auth/me", { token: "valid-token-expired" })).rejects.toThrow(ApiRequestError);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("KHÔNG gọi unauthorizedHandler khi nhận mã lỗi 401 nếu request không có token (ví dụ login sai mật khẩu)", async () => {
    const handler = vi.fn();
    registerUnauthorizedHandler(handler);
    vi.spyOn(authStorage, "getStoredToken").mockReturnValue(null);

    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: "Unauthorized",
      json: async () => ({
        status: 401,
        error: { code: "BAD_CREDENTIALS", message: "Email hoặc mật khẩu không chính xác" },
      }),
    });

    await expect(
      apiRequest("/api/v1/auth/login", {
        method: "POST",
        body: { email: "user@example.com", password: "wrong" },
        token: null,
      }),
    ).rejects.toMatchObject({
      code: "BAD_CREDENTIALS",
      status: 401,
    });

    expect(handler).not.toHaveBeenCalled();
  });

  it("KHÔNG gọi unauthorizedHandler khi nhận mã lỗi 403 Forbidden (không nhầm 403 là logout)", async () => {
    const handler = vi.fn();
    registerUnauthorizedHandler(handler);

    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      statusText: "Forbidden",
      json: async () => ({
        status: 403,
        error: { code: "FORBIDDEN", message: "Bạn không có quyền thực hiện thao tác này" },
      }),
    });

    await expect(apiRequest("/api/v1/hr/jobs/10", { token: "candidate-token" })).rejects.toMatchObject({
      code: "FORBIDDEN",
      status: 403,
    });

    expect(handler).not.toHaveBeenCalled();
  });
});
