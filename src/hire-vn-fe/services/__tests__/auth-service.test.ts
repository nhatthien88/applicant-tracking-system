import { describe, it, expect, vi, beforeEach } from "vitest";
import * as authService from "../auth-service";
import * as api from "../api";
import { AuthResponse } from "@/types/auth";

describe("services/auth-service.ts", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("login gọi POST /api/v1/auth/login với đúng body", async () => {
    const mockResponse: AuthResponse = {
      accessToken: "mock-jwt-token",
      tokenType: "Bearer",
      expiresIn: 3600,
      userId: 1,
      role: "CANDIDATE",
    };

    const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockResponse);

    const result = await authService.login({
      email: "candidate@example.com",
      password: "Password123",
    });

    expect(spy).toHaveBeenCalledWith("/api/v1/auth/login", {
      method: "POST",
      body: {
        email: "candidate@example.com",
        password: "Password123",
      },
    });
    expect(result).toEqual(mockResponse);
  });

  it("register gọi POST /api/v1/auth/register với đúng body", async () => {
    const mockResponse: AuthResponse = {
      accessToken: "mock-jwt-token-register",
      tokenType: "Bearer",
      expiresIn: 3600,
      userId: 2,
      role: "CANDIDATE",
    };

    const spy = vi.spyOn(api, "apiRequest").mockResolvedValue(mockResponse);

    const result = await authService.register({
      fullName: "Nguyễn Văn A",
      email: "candidate@example.com",
      password: "Password123",
    });

    expect(spy).toHaveBeenCalledWith("/api/v1/auth/register", {
      method: "POST",
      body: {
        fullName: "Nguyễn Văn A",
        email: "candidate@example.com",
        password: "Password123",
      },
    });
    expect(result).toEqual(mockResponse);
  });
});
