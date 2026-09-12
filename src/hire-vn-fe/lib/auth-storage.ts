import { Role, UserSession, VALID_ROLES } from "@/types/auth";

const AUTH_SESSION_KEY = "hirevn_auth_session";

let cachedSession: UserSession | null = null;
let isInitialized = false;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

/**
 * Kiểm tra cấu trúc session hợp lệ:
 * - userId là số nguyên dương (> 0)
 * - role hợp lệ ("ADMIN" | "HR" | "CANDIDATE" | "INTERVIEWER")
 * - accessToken là chuỗi không rỗng
 * - expiresAt nếu có phải là số timestamp trong tương lai (chưa hết hạn)
 */
export function isValidSession(data: unknown): data is UserSession {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return false;
  }
  const s = data as Record<string, unknown>;

  if (typeof s.userId !== "number" || !Number.isInteger(s.userId) || s.userId <= 0) {
    return false;
  }

  if (typeof s.accessToken !== "string" || s.accessToken.trim().length === 0) {
    return false;
  }

  if (typeof s.role !== "string" || !VALID_ROLES.includes(s.role as Role)) {
    return false;
  }

  if (s.email !== undefined && typeof s.email !== "string") {
    return false;
  }

  if (typeof s.expiresAt !== "number" || Number.isNaN(s.expiresAt) || s.expiresAt <= Date.now()) {
    return false; // Bắt buộc phải có expiresAt hợp lệ và chưa hết hạn
  }

  return true;
}

export function subscribeAuthSession(callback: () => void): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

export function getStoredSession(): UserSession | null {
  if (typeof window === "undefined") {
    return null;
  }
  if (!isInitialized) {
    try {
      const raw = window.sessionStorage.getItem(AUTH_SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isValidSession(parsed)) {
          cachedSession = parsed;
        } else {
          // Session hỏng hoặc hết hạn -> dọn dẹp storage
          window.sessionStorage.removeItem(AUTH_SESSION_KEY);
          cachedSession = null;
        }
      } else {
        cachedSession = null;
      }
    } catch {
      try {
        window.sessionStorage.removeItem(AUTH_SESSION_KEY);
      } catch {
        // Ignore storage errors
      }
      cachedSession = null;
    }
    isInitialized = true;
  }

  // Kiểm tra tính hợp lệ và hạn dùng của session trong bộ nhớ đệm
  if (cachedSession !== null) {
    if (!isValidSession(cachedSession)) {
      clearStoredSession();
      return null;
    }
  }

  return cachedSession;
}

export function setStoredSession(session: UserSession): void {
  if (!isValidSession(session)) {
    clearStoredSession();
    return;
  }

  cachedSession = session;
  isInitialized = true;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage write errors
    }
  }
  notify();
}

export function clearStoredSession(): void {
  cachedSession = null;
  isInitialized = true;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(AUTH_SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  notify();
}

export function getStoredToken(): string | null {
  const session = getStoredSession();
  return session ? session.accessToken : null;
}
