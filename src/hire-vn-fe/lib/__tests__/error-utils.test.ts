import { describe, it, expect } from "vitest";
import { getSafeVietnameseErrorMessage } from "../error-utils";
import { ApiRequestError } from "@/services/api";

describe("lib/error-utils.ts", () => {
  it("chuyển đổi mã lỗi 400 và VALIDATION_FAILED sang tiếng Việt", () => {
    const errValidation = new ApiRequestError("VALIDATION_FAILED", "Title is too short", 400);
    expect(getSafeVietnameseErrorMessage(errValidation)).toBe(
      "Dữ liệu cung cấp không hợp lệ. Vui lòng kiểm tra lại thông tin.",
    );

    const err400Other = new ApiRequestError("BAD_REQUEST", "Bad request syntax", 400);
    expect(getSafeVietnameseErrorMessage(err400Other)).toBe("Yêu cầu không hợp lệ. Vui lòng kiểm tra lại.");
  });

  it("chuyển đổi mã lỗi 401 sang tiếng Việt", () => {
    const err401 = new ApiRequestError("UNAUTHORIZED", "Token expired", 401);
    expect(getSafeVietnameseErrorMessage(err401)).toBe(
      "Phiên làm việc đã hết hạn hoặc thông tin đăng nhập không chính xác. Vui lòng đăng nhập lại.",
    );
  });

  it("chuyển đổi mã lỗi 403 sang tiếng Việt", () => {
    const err403 = new ApiRequestError("ACCESS_DENIED", "Forbidden", 403);
    expect(getSafeVietnameseErrorMessage(err403)).toBe("Bạn không có quyền thực hiện thao tác này.");
  });

  it("chuyển đổi mã lỗi 404 sang tiếng Việt", () => {
    const err404 = new ApiRequestError("NOT_FOUND", "Entity not found", 404);
    expect(getSafeVietnameseErrorMessage(err404)).toBe("Không tìm thấy dữ liệu yêu cầu trên hệ thống.");
  });

  it("chuyển đổi mã lỗi 409 sang tiếng Việt", () => {
    const err409 = new ApiRequestError("CONFLICT", "Optimistic lock error", 409);
    expect(getSafeVietnameseErrorMessage(err409)).toBe(
      "Dữ liệu đã bị thay đổi bởi thao tác khác hoặc đã tồn tại trên hệ thống. Vui lòng tải lại dữ liệu mới nhất.",
    );
  });

  it("chuyển đổi mã lỗi 500+ sang tiếng Việt", () => {
    const err500 = new ApiRequestError("INTERNAL_ERROR", "NullPointerException on backend", 500);
    expect(getSafeVietnameseErrorMessage(err500)).toBe(
      "Máy chủ gặp sự cố khi xử lý dữ liệu. Vui lòng thử lại sau ít phút.",
    );

    const err503 = new ApiRequestError("SERVICE_UNAVAILABLE", "Service down", 503);
    expect(getSafeVietnameseErrorMessage(err503)).toBe(
      "Máy chủ gặp sự cố khi xử lý dữ liệu. Vui lòng thử lại sau ít phút.",
    );
  });

  it("trả về chuỗi rỗng khi lỗi là AbortError", () => {
    const abortErr = new DOMException("The user aborted a request.", "AbortError");
    expect(getSafeVietnameseErrorMessage(abortErr)).toBe("");

    const errorAbort = new Error("AbortError");
    errorAbort.name = "AbortError";
    expect(getSafeVietnameseErrorMessage(errorAbort)).toBe("");
  });

  it("trả về fallback message khi lỗi là mạng hoặc đối tượng không xác định", () => {
    expect(getSafeVietnameseErrorMessage(new Error("Network failed"))).toBe(
      "Không thể kết nối đến máy chủ. Vui lòng thử lại sau.",
    );
    expect(getSafeVietnameseErrorMessage("unknown error", "Thông báo tùy biến")).toBe("Thông báo tùy biến");
  });
});
