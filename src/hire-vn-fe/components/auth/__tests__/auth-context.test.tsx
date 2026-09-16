import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { AuthProvider, useAuth } from "@/context/auth-context";
import * as authService from "@/services/auth-service";
import * as authStorage from "@/lib/auth-storage";
import { AuthResponse } from "@/types/auth";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
  usePathname: () => "/",
}));

function TestConsumer() {
  const { isAuthenticated, role, userId, login, logout } = useAuth();

  return (
    <div>
      <div data-testid="auth-status">{isAuthenticated ? "AUTHENTICATED" : "GUEST"}</div>
      <div data-testid="role">{role || "NO_ROLE"}</div>
      <div data-testid="user-id">{userId || "NO_ID"}</div>
      <button onClick={() => login({ email: "hr@example.com", password: "Password123" })}>Đăng nhập</button>
      <button onClick={logout}>Đăng xuất</button>
    </div>
  );
}

describe("context/auth-context.tsx", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    authStorage.clearStoredSession();
  });

  it("hydrate session từ sessionStorage khi mount", () => {
    authStorage.setStoredSession({
      userId: 5,
      role: "HR",
      accessToken: "token-hr-123",
      email: "hr@example.com",
      expiresAt: Date.now() + 3600 * 1000,
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    );

    expect(screen.getByTestId("auth-status")).toHaveTextContent("AUTHENTICATED");
    expect(screen.getByTestId("role")).toHaveTextContent("HR");
    expect(screen.getByTestId("user-id")).toHaveTextContent("5");
  });

  it("cập nhật state và lưu storage sau khi login thành công", async () => {
    const mockAuthResponse: AuthResponse = {
      accessToken: "token-new",
      tokenType: "Bearer",
      expiresIn: 3600,
      userId: 9,
      role: "CANDIDATE",
    };

    vi.spyOn(authService, "login").mockResolvedValue(mockAuthResponse);

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    );

    expect(screen.getByTestId("auth-status")).toHaveTextContent("GUEST");

    await act(async () => {
      screen.getByText("Đăng nhập").click();
    });

    expect(screen.getByTestId("auth-status")).toHaveTextContent("AUTHENTICATED");
    expect(screen.getByTestId("role")).toHaveTextContent("CANDIDATE");
    expect(screen.getByTestId("user-id")).toHaveTextContent("9");
    expect(authStorage.getStoredToken()).toBe("token-new");
  });

  it("xóa session và đưa về guest khi logout", async () => {
    authStorage.setStoredSession({
      userId: 1,
      role: "ADMIN",
      accessToken: "admin-token",
      expiresAt: Date.now() + 3600 * 1000,
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    );

    expect(screen.getByTestId("auth-status")).toHaveTextContent("AUTHENTICATED");

    await act(async () => {
      screen.getByText("Đăng xuất").click();
    });

    expect(screen.getByTestId("auth-status")).toHaveTextContent("GUEST");
    expect(authStorage.getStoredSession()).toBeNull();
  });

  it("tính toán expiresAt từ expiresIn khi login", async () => {
    const mockAuthResponse: AuthResponse = {
      accessToken: "token-exp",
      tokenType: "Bearer",
      expiresIn: 7200,
      userId: 12,
      role: "HR",
    };

    vi.spyOn(authService, "login").mockResolvedValue(mockAuthResponse);

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    );

    await act(async () => {
      screen.getByText("Đăng nhập").click();
    });

    const stored = authStorage.getStoredSession();
    expect(stored?.expiresAt).toBeDefined();
    expect(stored!.expiresAt!).toBeGreaterThan(Date.now());
  });
});
