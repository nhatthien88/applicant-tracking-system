import { ApiRequestError } from "@/services/api";

const VIETNAMESE_REGEX = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

const DEFAULT_FALLBACK_MESSAGE = "Không thể kết nối đến máy chủ. Vui lòng thử lại sau.";

/**
 * Chuyển đổi an toàn các lỗi API / HTTP / Network sang thông báo tiếng Việt có nghĩa.
 * Giữ nguyên các thông báo nghiệp vụ tiếng Việt đã được format chuẩn từ backend/service.
 * Tuyệt đối không để lộ thông điệp tiếng Anh thô hay chi tiết kỹ thuật nhạy cảm ra UI.
 */
export function getSafeVietnameseErrorMessage(err: unknown, fallbackMessage?: string): string {
  const finalFallback = fallbackMessage || DEFAULT_FALLBACK_MESSAGE;

  if (err instanceof ApiRequestError) {
    // Nếu err.message đã là tiếng Việt có dấu hợp lệ, ưu tiên hiển thị thông điệp nghiệp vụ cụ thể này
    if (err.message && VIETNAMESE_REGEX.test(err.message)) {
      return err.message;
    }

    if (err.status === 400) {
      if (err.code === "VALIDATION_FAILED") {
        return "Dữ liệu cung cấp không hợp lệ. Vui lòng kiểm tra lại thông tin.";
      }
      return fallbackMessage || "Yêu cầu không hợp lệ. Vui lòng kiểm tra lại.";
    }

    if (err.status === 401) {
      return "Phiên làm việc đã hết hạn hoặc thông tin đăng nhập không chính xác. Vui lòng đăng nhập lại.";
    }

    if (err.status === 403) {
      return "Bạn không có quyền thực hiện thao tác này.";
    }

    if (err.status === 404) {
      return "Không tìm thấy dữ liệu yêu cầu trên hệ thống.";
    }

    if (err.status === 409) {
      return "Dữ liệu đã bị thay đổi bởi thao tác khác hoặc đã tồn tại trên hệ thống. Vui lòng tải lại dữ liệu mới nhất.";
    }

    if (err.status >= 500) {
      return fallbackMessage || "Máy chủ gặp sự cố khi xử lý dữ liệu. Vui lòng thử lại sau ít phút.";
    }

    return finalFallback;
  }

  if (err instanceof DOMException && err.name === "AbortError") {
    return "";
  }

  if (err instanceof Error) {
    if (err.name === "AbortError") {
      return "";
    }
    if (err.message && VIETNAMESE_REGEX.test(err.message)) {
      return err.message;
    }
  }

  return finalFallback;
}

/**
 * Chuyển đổi lỗi validation chi tiết từ Backend sang thông điệp tiếng Việt thân thiện,
 * tuyệt đối không hiển thị trực tiếp chuỗi issue tiếng Anh thô ra UI.
 */
export function mapValidationErrorFieldToVietnamese(field: string, issue?: string): string {
  if (issue && VIETNAMESE_REGEX.test(issue)) {
    return issue;
  }

  const normalizedIssue = (issue || "").toLowerCase();

  switch (field) {
    case "email":
      if (normalizedIssue.includes("email") || normalizedIssue.includes("well-formed")) {
        return "Địa chỉ email không đúng định dạng.";
      }
      return "Địa chỉ email không hợp lệ hoặc không được để trống.";

    case "password":
      if (
        normalizedIssue.includes("8") ||
        normalizedIssue.includes("72") ||
        normalizedIssue.includes("size") ||
        normalizedIssue.includes("length")
      ) {
        return "Mật khẩu phải có độ dài từ 8 đến 72 ký tự.";
      }
      return "Mật khẩu không hợp lệ hoặc không được để trống.";

    case "fullName":
      if (normalizedIssue.includes("size") || normalizedIssue.includes("length")) {
        return "Họ và tên phải có độ dài từ 2 đến 255 ký tự.";
      }
      return "Vui lòng nhập họ và tên hợp lệ.";

    case "title":
      return "Tiêu đề tin tuyển dụng không được để trống.";

    case "location":
      return "Địa điểm làm việc không được để trống.";

    case "deadline":
      if (normalizedIssue.includes("future") || normalizedIssue.includes("date")) {
        return "Hạn nộp hồ sơ phải là ngày trong tương lai.";
      }
      return "Hạn nộp hồ sơ không hợp lệ.";

    case "description":
      return "Mô tả công việc không được để trống.";

    case "requirements":
      return "Yêu cầu công việc không được để trống.";

    case "benefits":
      return "Quyền lợi và đãi ngộ không hợp lệ.";

    case "phoneNumber":
      if (normalizedIssue.includes("size") || normalizedIssue.includes("length")) {
        return "Số điện thoại không được vượt quá 255 ký tự.";
      }
      return "Số điện thoại không đúng định dạng.";

    case "personalLink":
      if (normalizedIssue.includes("size") || normalizedIssue.includes("length")) {
        return "Liên kết cá nhân không được vượt quá 255 ký tự.";
      }
      return "Liên kết cá nhân không hợp lệ.";

    case "role":
      return "Vai trò tài khoản không hợp lệ.";

    default:
      return "Dữ liệu cung cấp không hợp lệ. Vui lòng kiểm tra lại.";
  }
}
