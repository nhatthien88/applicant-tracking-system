import { apiRequest } from "@/services/api";
import { PageResponse } from "@/types/api";
import { AdminUserResponse, CreateStaffUserRequest } from "@/types/admin";

/**
 * Lấy danh sách người dùng hệ thống có phân trang cho Admin.
 *
 * @param page Chỉ số trang request (0-based)
 * @param size Số lượng bản ghi mỗi trang (mặc định 10)
 * @param signal AbortSignal tùy chọn để hủy request
 */
export async function getAdminUsers(
  page = 0,
  size = 10,
  signal?: AbortSignal,
): Promise<PageResponse<AdminUserResponse>> {
  return apiRequest<PageResponse<AdminUserResponse>>(`/api/v1/admin/users?page=${page}&size=${size}`, {
    method: "GET",
    signal,
  });
}

/**
 * Tạo tài khoản nhân sự mới (HR hoặc INTERVIEWER) bởi Admin.
 *
 * @param request Dữ liệu tạo tài khoản nhân sự
 * @param signal AbortSignal tùy chọn để hủy request
 */
export async function createStaffUser(
  request: CreateStaffUserRequest,
  signal?: AbortSignal,
): Promise<AdminUserResponse> {
  return apiRequest<AdminUserResponse>("/api/v1/admin/users", {
    method: "POST",
    body: request,
    signal,
  });
}
