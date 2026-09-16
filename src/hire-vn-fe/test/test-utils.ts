import { UserSession } from "@/types/auth";

/**
 * Helper tạo mock session chuẩn cho các bài test.
 * Mọi mock session luôn có đủ:
 * - userId: number
 * - role: Role
 * - accessToken: string
 * - email?: string
 * - expiresAt: number (mặc định 1 giờ tới)
 */
export function createMockSession(overrides: Partial<UserSession> = {}): UserSession {
  return {
    userId: 1,
    role: "HR",
    accessToken: "mock-access-token",
    email: "test@hirevn.com",
    expiresAt: Date.now() + 3600 * 1000,
    ...overrides,
  };
}
