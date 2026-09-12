import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { RoleGuard } from "../role-guard";
import * as authContext from "@/context/auth-context";
import { Role } from "@/types/auth";
import { createMockSession } from "@/test/test-utils";

const mockPush = vi.fn();
let mockPathname = "/candidate/resumes";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => mockPathname,
}));

describe("components/auth/role-guard.tsx", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockPush.mockReset();
    mockPathname = "/candidate/resumes";
  });

  it("hiển thị trạng thái loading khi isLoading = true", () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: null,
      role: null,
      token: null,
      userId: null,
      isAuthenticated: false,
      isLoading: true,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    render(
      <RoleGuard allowedRoles={["HR"]}>
        <div>Nội dung bí mật</div>
      </RoleGuard>,
    );

    expect(screen.getByText("Đang kiểm tra quyền truy cập...")).toBeInTheDocument();
    expect(screen.queryByText("Nội dung bí mật")).not.toBeInTheDocument();
  });

  it("hiển thị thông báo từ chối truy cập khi sai vai trò", () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ userId: 1, role: "CANDIDATE", accessToken: "token" }),
      role: "CANDIDATE",
      token: "token",
      userId: 1,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    render(
      <RoleGuard allowedRoles={["HR"]}>
        <div>Trang quản lý tuyển dụng</div>
      </RoleGuard>,
    );

    expect(screen.getByText("Không có quyền truy cập")).toBeInTheDocument();
    expect(screen.queryByText("Trang quản lý tuyển dụng")).not.toBeInTheDocument();
  });

  it("từ chối truy cập và điều hướng login khi chưa đăng nhập", () => {
    mockPathname = "/candidate/resumes";
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: null,
      role: null,
      token: null,
      userId: null,
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    const { container } = render(
      <RoleGuard allowedRoles={["HR"]}>
        <div>Trang tuyển dụng</div>
      </RoleGuard>,
    );

    expect(mockPush).toHaveBeenCalledWith("/login?redirect=%2Fcandidate%2Fresumes");
    expect(container).toBeEmptyDOMElement();
  });

  it("từ chối truy cập và điều hướng login khi session có vai trò không hợp lệ", () => {
    mockPathname = "/hr/jobs";
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ userId: 1, role: "INVALID_ROLE" as unknown as Role, accessToken: "token" }),
      role: "INVALID_ROLE" as unknown as Role,
      token: "token",
      userId: 1,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    const { container } = render(
      <RoleGuard allowedRoles={["HR"]}>
        <div>Trang tuyển dụng</div>
      </RoleGuard>,
    );

    expect(mockPush).toHaveBeenCalledWith("/login?redirect=%2Fhr%2Fjobs");
    expect(container).toBeEmptyDOMElement();
  });

  it("render nội dung khi vai trò hợp lệ", () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ userId: 2, role: "HR", accessToken: "token" }),
      role: "HR",
      token: "token",
      userId: 2,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    render(
      <RoleGuard allowedRoles={["HR"]}>
        <div>Trang quản lý tuyển dụng</div>
      </RoleGuard>,
    );

    expect(screen.getByText("Trang quản lý tuyển dụng")).toBeInTheDocument();
    expect(screen.queryByText("Không có quyền truy cập")).not.toBeInTheDocument();
  });
});
