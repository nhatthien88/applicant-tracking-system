import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  getStoredSession,
  setStoredSession,
  clearStoredSession,
  getStoredToken,
  isValidSession,
  subscribeAuthSession,
} from "../auth-storage";
import { UserSession } from "@/types/auth";

describe("lib/auth-storage.ts", () => {
  beforeEach(() => {
    clearStoredSession();
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });

  describe("isValidSession", () => {
    it("chấp nhận session hợp lệ với đầy đủ thông tin", () => {
      const validSession: UserSession = {
        userId: 1,
        role: "ADMIN",
        accessToken: "valid-token-123",
        email: "admin@example.com",
        expiresAt: Date.now() + 3600 * 1000,
      };
      expect(isValidSession(validSession)).toBe(true);
    });

    it("từ chối session nếu userId không hợp lệ (<= 0 hoặc không phải integer)", () => {
      expect(isValidSession({ userId: 0, role: "HR", accessToken: "token" })).toBe(false);
      expect(isValidSession({ userId: -5, role: "HR", accessToken: "token" })).toBe(false);
      expect(isValidSession({ userId: 1.5, role: "HR", accessToken: "token" })).toBe(false);
      expect(isValidSession({ userId: "1", role: "HR", accessToken: "token" })).toBe(false);
    });

    it("từ chối session nếu token rỗng hoặc khoảng trắng", () => {
      expect(isValidSession({ userId: 1, role: "HR", accessToken: "" })).toBe(false);
      expect(isValidSession({ userId: 1, role: "HR", accessToken: "   " })).toBe(false);
    });

    it("từ chối session nếu role không thuộc Role hợp lệ", () => {
      expect(isValidSession({ userId: 1, role: "SUPER_ADMIN", accessToken: "token" })).toBe(false);
      expect(isValidSession({ userId: 1, role: "", accessToken: "token" })).toBe(false);
      expect(isValidSession({ userId: 1, role: undefined, accessToken: "token" })).toBe(false);
    });

    it("từ chối session nếu thiếu expiresAt hoặc expiresAt không phải số", () => {
      expect(isValidSession({ userId: 1, role: "HR", accessToken: "token" })).toBe(false);
      expect(isValidSession({ userId: 1, role: "HR", accessToken: "token", expiresAt: "invalid" })).toBe(false);
      expect(isValidSession({ userId: 1, role: "HR", accessToken: "token", expiresAt: NaN })).toBe(false);
    });

    it("từ chối session nếu token đã hết hạn (expiresAt trong quá khứ)", () => {
      const expiredSession: UserSession = {
        userId: 1,
        role: "CANDIDATE",
        accessToken: "token",
        expiresAt: Date.now() - 1000,
      };
      expect(isValidSession(expiredSession)).toBe(false);
    });
  });

  describe("getStoredSession & setStoredSession", () => {
    it("lưu và đọc session hợp lệ", () => {
      const session: UserSession = {
        userId: 10,
        role: "CANDIDATE",
        accessToken: "candidate-token",
        email: "candidate@example.com",
        expiresAt: Date.now() + 3600 * 1000,
      };

      setStoredSession(session);
      expect(getStoredSession()).toEqual(session);
      expect(getStoredToken()).toBe("candidate-token");
    });

    it("tự động xóa và trả về null khi session trong sessionStorage bị hỏng JSON", () => {
      window.sessionStorage.setItem("hirevn_auth_session", "{invalid-json");
      clearStoredSession(); // reset memory cache

      expect(getStoredSession()).toBeNull();
      expect(window.sessionStorage.getItem("hirevn_auth_session")).toBeNull();
    });

    it("tự động xóa và trả về null khi session trong sessionStorage thiếu role hoặc userId không hợp lệ", () => {
      window.sessionStorage.setItem(
        "hirevn_auth_session",
        JSON.stringify({ userId: 0, role: "UNKNOWN", accessToken: "token", expiresAt: Date.now() + 3600 * 1000 }),
      );
      clearStoredSession();

      expect(getStoredSession()).toBeNull();
      expect(window.sessionStorage.getItem("hirevn_auth_session")).toBeNull();
    });

    it("tự động xóa và trả về null khi session đã hết hạn", () => {
      const expiredSession: UserSession = {
        userId: 2,
        role: "HR",
        accessToken: "hr-token",
        expiresAt: Date.now() - 5000,
      };

      window.sessionStorage.setItem("hirevn_auth_session", JSON.stringify(expiredSession));
      clearStoredSession();

      expect(getStoredSession()).toBeNull();
      expect(window.sessionStorage.getItem("hirevn_auth_session")).toBeNull();
    });

    it("thông báo cho các subscriber khi session thay đổi", () => {
      const subscriber = vi.fn();
      const unsubscribe = subscribeAuthSession(subscriber);

      setStoredSession({
        userId: 5,
        role: "INTERVIEWER",
        accessToken: "interviewer-token",
        expiresAt: Date.now() + 3600 * 1000,
      });

      expect(subscriber).toHaveBeenCalledTimes(1);

      clearStoredSession();
      expect(subscriber).toHaveBeenCalledTimes(2);

      unsubscribe();
      setStoredSession({
        userId: 5,
        role: "INTERVIEWER",
        accessToken: "interviewer-token",
        expiresAt: Date.now() + 3600 * 1000,
      });
      expect(subscriber).toHaveBeenCalledTimes(2);
    });
  });
});
