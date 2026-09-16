import { describe, it, expect, vi, beforeEach } from "vitest";
import { getAdminUsers, createStaffUser } from "../admin-service";
import * as api from "../api";
import { AdminUserResponse, CreateStaffUserRequest } from "@/types/admin";
import { PageResponse } from "@/types/api";

describe("services/admin-service.ts", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("getAdminUsers", () => {
    it("gửi GET request tới /api/v1/admin/users với params phân trang mặc định (page=0, size=10)", async () => {
      const mockUser: AdminUserResponse = {
        id: 1,
        email: "admin@hirevn.com",
        fullName: "Hệ thống Quản trị",
        role: "ADMIN",
        active: true,
        createdAt: "2026-09-01T08:00:00Z",
      };

      const mockResponse: PageResponse<AdminUserResponse> = {
        data: [mockUser],
        page: 1,
        pageSize: 10,
        total: 1,
      };

      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockResponse);

      const result = await getAdminUsers();

      expect(spy).toHaveBeenCalledWith("/api/v1/admin/users?page=0&size=10", {
        method: "GET",
        signal: undefined,
      });
      expect(result.data).toHaveLength(1);
      expect(result.data[0].email).toBe("admin@hirevn.com");
      expect(result.data[0].role).toBe("ADMIN");
    });

    it("gửi GET request với tham số trang tùy chỉnh và chuyển AbortSignal", async () => {
      const mockResponse: PageResponse<AdminUserResponse> = {
        data: [],
        page: 2,
        pageSize: 5,
        total: 10,
      };

      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockResponse);
      const controller = new AbortController();

      const result = await getAdminUsers(1, 5, controller.signal);

      expect(spy).toHaveBeenCalledWith("/api/v1/admin/users?page=1&size=5", {
        method: "GET",
        signal: controller.signal,
      });
      expect(result.total).toBe(10);
    });
  });

  describe("createStaffUser", () => {
    it("gửi POST request tới /api/v1/admin/users với request body tạo HR", async () => {
      const request: CreateStaffUserRequest = {
        fullName: "Nguyễn Văn HR",
        email: "hr.nguyen@hirevn.com",
        password: "SecurePassword123",
        role: "HR",
      };

      const mockCreatedUser: AdminUserResponse = {
        id: 10,
        email: "hr.nguyen@hirevn.com",
        fullName: "Nguyễn Văn HR",
        role: "HR",
        active: true,
        createdAt: "2026-09-07T10:00:00Z",
      };

      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockCreatedUser);

      const result = await createStaffUser(request);

      expect(spy).toHaveBeenCalledWith("/api/v1/admin/users", {
        method: "POST",
        body: request,
        signal: undefined,
      });
      expect(result.id).toBe(10);
      expect(result.role).toBe("HR");
      expect(result.fullName).toBe("Nguyễn Văn HR");
    });

    it("gửi POST request tạo INTERVIEWER thành công", async () => {
      const request: CreateStaffUserRequest = {
        fullName: "Trần Thị Giám Khảo",
        email: "interviewer.tran@hirevn.com",
        password: "AnotherPassword456",
        role: "INTERVIEWER",
      };

      const mockCreatedUser: AdminUserResponse = {
        id: 11,
        email: "interviewer.tran@hirevn.com",
        fullName: "Trần Thị Giám Khảo",
        role: "INTERVIEWER",
        active: true,
        createdAt: "2026-09-07T10:15:00Z",
      };

      const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockCreatedUser);
      const controller = new AbortController();

      const result = await createStaffUser(request, controller.signal);

      expect(spy).toHaveBeenCalledWith("/api/v1/admin/users", {
        method: "POST",
        body: request,
        signal: controller.signal,
      });
      expect(result.id).toBe(11);
      expect(result.role).toBe("INTERVIEWER");
    });
  });
});
