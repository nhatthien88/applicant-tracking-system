import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authContext from "@/context/auth-context";
import * as navigation from "next/navigation";
import { AppHeader } from "../app-header";
import { createMockSession } from "@/test/test-utils";

vi.mock("next/navigation", () => ({
  usePathname: vi.fn(),
}));

describe("components/layout/app-header", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(navigation, "usePathname").mockReturnValue("/candidate/resumes");
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      role: "CANDIDATE",
      token: "candidate-token",
      userId: 10,
      session: createMockSession({ role: "CANDIDATE", email: "candidate@example.com" }),
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });
  });

  it("mở, đóng menu mobile và trả focus về nút menu", () => {
    render(<AppHeader />);

    const menuButton = screen.getByRole("button", { name: "Mở menu điều hướng" });
    fireEvent.click(menuButton);

    expect(menuButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("navigation", { name: "Điều hướng chính trên điện thoại" })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("navigation", { name: "Điều hướng chính trên điện thoại" })).not.toBeInTheDocument();
    expect(document.activeElement).toBe(menuButton);
  });

  it("hiển thị email và nút Đăng xuất, không hiển thị badge role CANDIDATE khi đã đăng nhập", () => {
    const mockLogout = vi.fn();
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      role: "CANDIDATE",
      token: "candidate-token",
      userId: 10,
      session: createMockSession({ role: "CANDIDATE", email: "candidate@example.com" }),
      login: vi.fn(),
      register: vi.fn(),
      logout: mockLogout,
    });

    render(<AppHeader />);

    // Email và nút đăng xuất phải hiển thị
    expect(screen.getByText("candidate@example.com")).toBeInTheDocument();
    const logoutBtn = screen.getByRole("button", { name: /Đăng xuất/i });
    expect(logoutBtn).toBeInTheDocument();

    // Không còn badge role CANDIDATE trên header
    expect(screen.queryByText("CANDIDATE")).not.toBeInTheDocument();

    // Nhấn Đăng xuất gọi hàm logout
    fireEvent.click(logoutBtn);
    expect(mockLogout).toHaveBeenCalledTimes(1);
  });

  it("không hiển thị badge role ADMIN khi đăng nhập với vai trò ADMIN", () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      role: "ADMIN",
      token: "admin-token",
      userId: 1,
      session: createMockSession({ role: "ADMIN", email: "admin@hirevn.com" }),
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    render(<AppHeader />);

    expect(screen.getByText("admin@hirevn.com")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Đăng xuất/i })).toBeInTheDocument();
    expect(screen.queryByText("ADMIN")).not.toBeInTheDocument();
  });

  it("hiển thị nút Đăng nhập và Đăng ký khi chưa đăng nhập", () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
      role: null,
      token: null,
      userId: null,
      session: null,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    render(<AppHeader />);

    expect(screen.getByRole("button", { name: "Đăng nhập" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Đăng ký" })).toBeInTheDocument();
    expect(screen.queryByText("Đăng xuất")).not.toBeInTheDocument();
  });
});
