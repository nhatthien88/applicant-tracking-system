import { apiRequest } from "./api";
import { UserProfileResponse, UpdateProfileRequest } from "@/types/profile";

/**
 * Lấy thông tin hồ sơ cá nhân của người dùng hiện tại
 * Endpoint: GET /api/v1/users/me/profile
 */
export async function getProfile(signal?: AbortSignal): Promise<UserProfileResponse> {
  return apiRequest<UserProfileResponse>("/api/v1/users/me/profile", { signal });
}

/**
 * Cập nhật thông tin hồ sơ cá nhân của người dùng hiện tại
 * Endpoint: PATCH /api/v1/users/me/profile
 */
export async function updateProfile(data: UpdateProfileRequest, signal?: AbortSignal): Promise<UserProfileResponse> {
  return apiRequest<UserProfileResponse>("/api/v1/users/me/profile", {
    method: "PATCH",
    body: data,
    signal,
  });
}
