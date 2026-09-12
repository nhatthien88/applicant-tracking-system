import { Role } from "@/types/auth";

/**
 * Tạo URL chuyển hướng đăng nhập kèm query param redirect
 * Ví dụ: /jobs/12 -> /login?redirect=%2Fjobs%2F12
 */
export function createLoginRedirectUrl(redirectPath: string): string {
  if (
    !redirectPath ||
    typeof redirectPath !== "string" ||
    !redirectPath.startsWith("/") ||
    redirectPath.startsWith("//") ||
    redirectPath.startsWith("/\\")
  ) {
    return "/login";
  }
  return `/login?redirect=${encodeURIComponent(redirectPath)}`;
}

/**
 * Trả về trang mặc định của từng vai trò khi không có redirect cụ thể
 */
export function getDefaultRouteForRole(role: Role): string {
  switch (role) {
    case "ADMIN":
      return "/admin/users";
    case "HR":
      return "/hr/jobs";
    case "CANDIDATE":
      return "/jobs";
    case "INTERVIEWER":
      return "/jobs";
    default:
      return "/jobs";
  }
}

/**
 * Kiểm tra xem đường dẫn có được phép truy cập bởi vai trò này không.
 * Ngăn chặn việc redirect người dùng vào trang trái quyền (ví dụ: Candidate vào /hr/..., HR vào /candidate/...).
 */
export function isAllowedPathForRole(role: Role, path: string): boolean {
  // Chuẩn hóa path: chỉ lấy pathname trước query param hoặc hash
  const pathname = path.split("?")[0].split("#")[0];

  // Các trang công khai ai cũng được vào
  if (pathname === "/" || pathname === "/jobs" || pathname.startsWith("/jobs/")) {
    return true;
  }

  switch (role) {
    case "ADMIN":
      // Admin được vào trang quản trị hoặc xem jobs công khai
      return pathname.startsWith("/admin");
    case "HR":
      // HR được vào các trang /hr
      return pathname.startsWith("/hr");
    case "CANDIDATE":
      // Candidate được vào các trang /candidate
      return pathname.startsWith("/candidate");
    case "INTERVIEWER":
      // Interviewer xem jobs
      return pathname === "/jobs" || pathname.startsWith("/jobs/");
    default:
      return false;
  }
}

/**
 * Kiểm tra và làm sạch redirect URL để chống Open Redirect và chống truy cập sai vai trò
 */
export function getSafeRedirectUrl(redirectParam: string | null | undefined, role: Role): string {
  if (!redirectParam || typeof redirectParam !== "string") {
    return getDefaultRouteForRole(role);
  }

  const trimmed = redirectParam.trim();

  // 1. Phải bắt đầu bằng 1 dấu '/' và không được bắt đầu bằng '//' hoặc '/\' hoặc chứa domain tuyệt đối
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return getDefaultRouteForRole(role);
  }

  // 2. Chặn các giao thức nguy hiểm như javascript:, data:, vbscript:
  const lower = trimmed.toLowerCase();
  if (lower.includes("javascript:") || lower.includes("data:") || lower.includes("vbscript:")) {
    return getDefaultRouteForRole(role);
  }

  // 3. Không cho phép redirect về chính trang login hoặc register
  if (
    trimmed === "/login" ||
    trimmed.startsWith("/login?") ||
    trimmed === "/register" ||
    trimmed.startsWith("/register?")
  ) {
    return getDefaultRouteForRole(role);
  }

  // 4. Kiểm tra quyền hạn theo vai trò
  if (!isAllowedPathForRole(role, trimmed)) {
    return getDefaultRouteForRole(role);
  }

  return trimmed;
}
