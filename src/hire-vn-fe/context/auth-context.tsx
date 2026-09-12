"use client";

import React, { createContext, useContext, useEffect, useCallback, useTransition, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { AuthResponse, LoginRequest, RegisterRequest, Role, UserSession } from "@/types/auth";
import { clearStoredSession, getStoredSession, setStoredSession, subscribeAuthSession } from "@/lib/auth-storage";
import { registerUnauthorizedHandler } from "@/services/api";
import * as authService from "@/services/auth-service";

interface AuthContextType {
  session: UserSession | null;
  role: Role | null;
  token: string | null;
  userId: number | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginRequest) => Promise<AuthResponse>;
  register: (data: RegisterRequest) => Promise<AuthResponse>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function getServerSnapshot(): null {
  return null;
}

function subscribeToHydration(): () => void {
  return () => undefined;
}

function getClientHydrationSnapshot(): true {
  return true;
}

function getServerHydrationSnapshot(): false {
  return false;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const session = useSyncExternalStore(subscribeAuthSession, getStoredSession, getServerSnapshot);
  const router = useRouter();
  const isHydrated = useSyncExternalStore(subscribeToHydration, getClientHydrationSnapshot, getServerHydrationSnapshot);
  const [, startTransition] = useTransition();

  const handleUnauthorized = useCallback(() => {
    clearStoredSession();
    startTransition(() => {
      router.push("/login");
    });
  }, [router]);

  // Hook global 401 handler
  useEffect(() => {
    registerUnauthorizedHandler(handleUnauthorized);
    return () => {
      registerUnauthorizedHandler(null);
    };
  }, [handleUnauthorized]);

  // Tự động kiểm tra và xử lý khi session hết hạn (expiresAt)
  useEffect(() => {
    if (!session?.expiresAt) return;
    const remainingTime = session.expiresAt - Date.now();
    if (remainingTime <= 0) {
      handleUnauthorized();
      return;
    }
    const timer = setTimeout(() => {
      handleUnauthorized();
    }, remainingTime);
    return () => clearTimeout(timer);
  }, [session?.expiresAt, handleUnauthorized]);

  const login = useCallback(async (credentials: LoginRequest): Promise<AuthResponse> => {
    const response = await authService.login(credentials);
    const validExpiresIn =
      typeof response.expiresIn === "number" && response.expiresIn > 0 ? response.expiresIn : 86400;
    const expiresAt = Date.now() + validExpiresIn * 1000;
    const newSession: UserSession = {
      userId: response.userId,
      role: response.role,
      accessToken: response.accessToken,
      email: credentials.email,
      expiresAt,
    };
    setStoredSession(newSession);
    return response;
  }, []);

  const register = useCallback(async (data: RegisterRequest): Promise<AuthResponse> => {
    const response = await authService.register(data);
    const validExpiresIn =
      typeof response.expiresIn === "number" && response.expiresIn > 0 ? response.expiresIn : 86400;
    const expiresAt = Date.now() + validExpiresIn * 1000;
    const newSession: UserSession = {
      userId: response.userId,
      role: response.role,
      accessToken: response.accessToken,
      email: data.email,
      expiresAt,
    };
    setStoredSession(newSession);
    return response;
  }, []);

  const logout = useCallback(() => {
    clearStoredSession();
    startTransition(() => {
      router.push("/login");
    });
  }, [router]);

  const value: AuthContextType = {
    session,
    role: session ? session.role : null,
    token: session ? session.accessToken : null,
    userId: session ? session.userId : null,
    isAuthenticated: !!session?.accessToken,
    isLoading: !isHydrated,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth phải được sử dụng bên trong AuthProvider");
  }
  return context;
}
