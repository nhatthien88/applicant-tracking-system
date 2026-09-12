import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import ProtectedLayout from "../layout";
import * as authContext from "@/context/auth-context";
import * as navigation from "next/navigation";

import { createMockSession } from "@/test/test-utils";

vi.mock("next/navigation", () => ({
  useRouter: vi.fn(),
  usePathname: vi.fn(),
}));

describe("app/(protected)/layout", () => {
  const mockPush = vi.fn();

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(navigation, "useRouter").mockReturnValue({
      push: mockPush,
      back: vi.fn(),
      forward: vi.fn(),
      refresh: vi.fn(),
      replace: vi.fn(),
      prefetch: vi.fn(),
    });
    vi.spyOn(navigation, "usePathname").mockReturnValue("/hr/jobs");
  });

  it("hiển thị loading spinner và không render sidebar khi đang tải session", () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      isAuthenticated: false,
      role: null,
      token: null,
      userId: null,
      isLoading: true,
      session: null,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    render(
      <ProtectedLayout>
        <div>Protected Content</div>
      </ProtectedLayout>,
    );

    expect(screen.getByText("Đang kiểm tra quyền truy cập...")).toBeInTheDocument();
    expect(screen.queryByText("Protected Content")).not.toBeInTheDocument();
    expect(screen.queryByText("HireVN")).not.toBeInTheDocument();
  });

  it("chuyển hướng về /login và không render sidebar khi chưa đăng nhập", () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      isAuthenticated: false,
      role: null,
      token: null,
      userId: null,
      isLoading: false,
      session: null,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    const { container } = render(
      <ProtectedLayout>
        <div>Protected Content</div>
      </ProtectedLayout>,
    );

    expect(mockPush).toHaveBeenCalledWith("/login?redirect=%2Fhr%2Fjobs");
    expect(container.firstChild).toBeNull();
  });

  it("render AppSidebar và nội dung khi đã đăng nhập hợp lệ", () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      isAuthenticated: true,
      role: "HR",
      token: "mock-token",
      userId: 1,
      isLoading: false,
      session: createMockSession({ role: "HR", email: "hr@company.com" }),
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    render(
      <ProtectedLayout>
        <div>Protected Content</div>
      </ProtectedLayout>,
    );

    expect(screen.getByText("Protected Content")).toBeInTheDocument();
    expect(screen.getAllByText("HireVN")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Nhà tuyển dụng")[0]).toBeInTheDocument();
  });
});
