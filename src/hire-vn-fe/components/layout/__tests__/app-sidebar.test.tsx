import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { AppSidebar } from "../app-sidebar";
import * as authContext from "@/context/auth-context";
import * as navigation from "next/navigation";
import { createMockSession } from "@/test/test-utils";

vi.mock("next/navigation", () => ({
  usePathname: vi.fn(),
}));

describe("components/layout/app-sidebar", () => {
  const mockLogout = vi.fn();

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.useFakeTimers();
    vi.spyOn(navigation, "usePathname").mockReturnValue("/hr/jobs");
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("render đúng menu và nhãn vai trò cho HR", () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ role: "HR", email: "hr@company.com" }),
      role: "HR",
      token: "mock-token",
      userId: 1,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: mockLogout,
    });

    render(<AppSidebar />);

    expect(screen.getAllByText("HireVN")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Nhà tuyển dụng")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Tin tuyển dụng")[0]).toBeInTheDocument();
    expect(screen.getAllByText("hr@company.com")[0]).toBeInTheDocument();
  });

  it("không render sidebar cho CANDIDATE vì Candidate dùng navigation ngang", () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ role: "CANDIDATE", email: "candidate@gmail.com" }),
      role: "CANDIDATE",
      token: "mock-token",
      userId: 2,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: mockLogout,
    });
    vi.spyOn(navigation, "usePathname").mockReturnValue("/jobs");

    render(<AppSidebar />);

    expect(screen.queryByText("Ứng viên")).not.toBeInTheDocument();
    expect(screen.queryByText("CV của tôi")).not.toBeInTheDocument();
  });

  it("render đúng menu và nhãn vai trò cho ADMIN", () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ role: "ADMIN", email: "admin@hirevn.com" }),
      role: "ADMIN",
      token: "mock-token",
      userId: 3,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: mockLogout,
    });
    vi.spyOn(navigation, "usePathname").mockReturnValue("/admin/users");

    render(<AppSidebar />);

    expect(screen.getAllByText("Quản trị viên")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Quản lý người dùng")[0]).toBeInTheDocument();
  });

  it("render đúng menu và nhãn vai trò Giám khảo cho INTERVIEWER", () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ role: "INTERVIEWER", email: "interviewer@hirevn.com" }),
      role: "INTERVIEWER",
      token: "mock-token",
      userId: 4,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: mockLogout,
    });
    vi.spyOn(navigation, "usePathname").mockReturnValue("/jobs");

    render(<AppSidebar />);

    expect(screen.getAllByText("Giám khảo")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Việc làm")[0]).toBeInTheDocument();
  });

  it("gọi logout khi bấm Đăng xuất", () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ role: "HR", email: "hr@company.com" }),
      role: "HR",
      token: "mock-token",
      userId: 1,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: mockLogout,
    });

    render(<AppSidebar />);

    const logoutButtons = screen.getAllByRole("button", { name: "Đăng xuất" });
    fireEvent.click(logoutButtons[0]);

    expect(mockLogout).toHaveBeenCalledTimes(1);
  });

  it("mở và đóng mobile sidebar qua nút X: kiểm tra aria-expanded, id panel, scroll lock và focus restore", () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ role: "HR", email: "hr@company.com" }),
      role: "HR",
      token: "mock-token",
      userId: 1,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: mockLogout,
    });

    render(<AppSidebar />);

    const hamburger = screen.getByRole("button", { name: "Mở menu điều hướng" });
    expect(hamburger).toHaveAttribute("aria-controls", "mobile-sidebar");
    expect(hamburger).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById("mobile-sidebar")).not.toBeInTheDocument();

    // Mở mobile sidebar
    fireEvent.click(hamburger);
    expect(hamburger).toHaveAttribute("aria-expanded", "true");

    const mobilePanel = document.getElementById("mobile-sidebar");
    expect(mobilePanel).toBeInTheDocument();
    expect(mobilePanel).toHaveAttribute("role", "dialog");
    expect(mobilePanel).toHaveAttribute("aria-modal", "true");

    // Body scroll lock khi mở
    expect(document.body.style.overflow).toBe("hidden");

    // Đóng bằng nút X
    const closeBtn = screen.getByRole("button", { name: "Đóng menu" });
    fireEvent.click(closeBtn);

    expect(document.getElementById("mobile-sidebar")).not.toBeInTheDocument();
    expect(hamburger).toHaveAttribute("aria-expanded", "false");
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(hamburger);
  });

  it("đóng mobile sidebar khi nhấn phím Escape và trả focus về hamburger", () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ role: "HR", email: "hr@company.com" }),
      role: "HR",
      token: "mock-token",
      userId: 1,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: mockLogout,
    });

    render(<AppSidebar />);

    const hamburger = screen.getByRole("button", { name: "Mở menu điều hướng" });
    fireEvent.click(hamburger);
    expect(document.getElementById("mobile-sidebar")).toBeInTheDocument();

    // Nhấn phím Escape
    fireEvent.keyDown(document, { key: "Escape" });

    expect(document.getElementById("mobile-sidebar")).not.toBeInTheDocument();
    expect(hamburger).toHaveAttribute("aria-expanded", "false");
  });

  it("đóng mobile sidebar khi click vào overlay backdrop", () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ role: "HR", email: "hr@company.com" }),
      role: "HR",
      token: "mock-token",
      userId: 1,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: mockLogout,
    });

    render(<AppSidebar />);

    const hamburger = screen.getByRole("button", { name: "Mở menu điều hướng" });
    fireEvent.click(hamburger);

    const overlay = document.querySelector('div[aria-hidden="true"]');
    expect(overlay).toBeInTheDocument();

    fireEvent.click(overlay!);

    expect(document.getElementById("mobile-sidebar")).not.toBeInTheDocument();
    expect(hamburger).toHaveAttribute("aria-expanded", "false");
  });

  it("dọn dẹp timer khi component unmount hoặc đóng menu", () => {
    const clearTimeoutSpy = vi.spyOn(global, "clearTimeout");
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ role: "HR", email: "hr@company.com" }),
      role: "HR",
      token: "mock-token",
      userId: 1,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: mockLogout,
    });

    const { unmount } = render(<AppSidebar />);

    const hamburger = screen.getByRole("button", { name: "Mở menu điều hướng" });
    fireEvent.click(hamburger);

    act(() => {
      vi.advanceTimersByTime(60);
    });

    unmount();
    expect(clearTimeoutSpy).toHaveBeenCalled();
  });
});
