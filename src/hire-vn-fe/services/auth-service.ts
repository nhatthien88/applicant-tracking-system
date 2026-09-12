import { apiRequest } from "./api";
import { AuthResponse, LoginRequest, RegisterRequest } from "@/types/auth";

/**
 * Gửi yêu cầu đăng nhập đến Backend
 */
export async function login(credentials: LoginRequest): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/v1/auth/login", {
    method: "POST",
    body: credentials,
  });
}

/**
 * Đăng ký tài khoản ứng viên mới
 */
export async function register(data: RegisterRequest): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/v1/auth/register", {
    method: "POST",
    body: data,
  });
}
