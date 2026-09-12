import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import RegisterPage from "../page";
import * as authContext from "@/context/auth-context";
import { ApiRequestError } from "@/services/api";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

describe("app/register/page.tsx", () => {
  const mockRegister = vi.fn();

  beforeEach(() => {
    vi.restoreAllMocks();
    mockPush.mockReset();
    mockRegister.mockReset();

    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: null,
      role: null,
      token: null,
      userId: null,
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(),
      register: mockRegister,
      logout: vi.fn(),
    });
  });

  it("hiển thị lỗi validation khi submit form để trống", async () => {
    render(<RegisterPage />);

    const submitButton = screen.getByRole("button", { name: /Tạo tài khoản ứng viên/i });
    fireEvent.click(submitButton);

    expect(await screen.findByText("Vui lòng nhập họ và tên của bạn")).toBeInTheDocument();
    expect(screen.getByText("Vui lòng nhập địa chỉ email")).toBeInTheDocument();
    expect(screen.getByText("Vui lòng nhập mật khẩu")).toBeInTheDocument();
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it("không hiển thị dấu * trên các nhãn nhưng vẫn giữ thuộc tính required trên các input", () => {
    render(<RegisterPage />);

    expect(screen.queryByText("*")).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Họ và tên/i)).toBeRequired();
    expect(screen.getByLabelText(/^Email/i)).toBeRequired();
    expect(screen.getByLabelText(/Mật khẩu/i)).toBeRequired();
  });

  describe("Kiểm tra biên độ dài mật khẩu (7, 8, 72, 73 ký tự)", () => {
    it("báo lỗi khi mật khẩu có 7 ký tự (dưới ngưỡng tối thiểu 8)", async () => {
      render(<RegisterPage />);

      fireEvent.change(screen.getByLabelText(/Họ và tên/i), { target: { value: "Nguyễn Văn A" } });
      fireEvent.change(screen.getByLabelText(/^Email/i), { target: { value: "a@example.com" } });
      fireEvent.change(screen.getByLabelText(/Mật khẩu/i), { target: { value: "1234567" } }); // 7 chars

      fireEvent.click(screen.getByRole("button", { name: /Tạo tài khoản ứng viên/i }));

      expect(await screen.findByText("Mật khẩu phải có ít nhất 8 ký tự")).toBeInTheDocument();
      expect(mockRegister).not.toHaveBeenCalled();
    });

    it("chấp nhận mật khẩu có đúng 8 ký tự (ngưỡng tối thiểu hợp lệ)", async () => {
      mockRegister.mockResolvedValue({
        accessToken: "token-8",
        tokenType: "Bearer",
        expiresIn: 3600,
        userId: 1,
        role: "CANDIDATE",
      });

      render(<RegisterPage />);

      fireEvent.change(screen.getByLabelText(/Họ và tên/i), { target: { value: "Nguyễn Văn A" } });
      fireEvent.change(screen.getByLabelText(/^Email/i), { target: { value: "a@example.com" } });
      fireEvent.change(screen.getByLabelText(/Mật khẩu/i), { target: { value: "12345678" } }); // 8 chars

      fireEvent.click(screen.getByRole("button", { name: /Tạo tài khoản ứng viên/i }));

      await waitFor(() => {
        expect(mockRegister).toHaveBeenCalledWith({
          fullName: "Nguyễn Văn A",
          email: "a@example.com",
          password: "12345678",
        });
        expect(mockPush).toHaveBeenCalledWith("/jobs");
      });
    });

    it("chấp nhận mật khẩu có đúng 72 ký tự (ngưỡng tối đa hợp lệ)", async () => {
      mockRegister.mockResolvedValue({
        accessToken: "token-72",
        tokenType: "Bearer",
        expiresIn: 3600,
        userId: 2,
        role: "CANDIDATE",
      });

      const pass72 = "A".repeat(72);

      render(<RegisterPage />);

      fireEvent.change(screen.getByLabelText(/Họ và tên/i), { target: { value: "Nguyễn Văn B" } });
      fireEvent.change(screen.getByLabelText(/^Email/i), { target: { value: "b@example.com" } });
      fireEvent.change(screen.getByLabelText(/Mật khẩu/i), { target: { value: pass72 } }); // 72 chars

      fireEvent.click(screen.getByRole("button", { name: /Tạo tài khoản ứng viên/i }));

      await waitFor(() => {
        expect(mockRegister).toHaveBeenCalledWith({
          fullName: "Nguyễn Văn B",
          email: "b@example.com",
          password: pass72,
        });
        expect(mockPush).toHaveBeenCalledWith("/jobs");
      });
    });

    it("báo lỗi khi mật khẩu có 73 ký tự (vượt ngưỡng tối đa 72)", async () => {
      const pass73 = "A".repeat(73);

      render(<RegisterPage />);

      fireEvent.change(screen.getByLabelText(/Họ và tên/i), { target: { value: "Nguyễn Văn C" } });
      fireEvent.change(screen.getByLabelText(/^Email/i), { target: { value: "c@example.com" } });
      fireEvent.change(screen.getByLabelText(/Mật khẩu/i), { target: { value: pass73 } }); // 73 chars

      fireEvent.click(screen.getByRole("button", { name: /Tạo tài khoản ứng viên/i }));

      expect(await screen.findByText("Mật khẩu không được vượt quá 72 ký tự")).toBeInTheDocument();
      expect(mockRegister).not.toHaveBeenCalled();
    });
  });

  it("chuyển đổi lỗi validation chi tiết từ Backend sang tiếng Việt thân thiện", async () => {
    mockRegister.mockRejectedValue(
      new ApiRequestError("VALIDATION_FAILED", "Validation failed for object='registerRequest'", 400, [
        { field: "password", issue: "size must be between 8 and 72" },
        { field: "email", issue: "must be a well-formed email address" },
      ]),
    );

    render(<RegisterPage />);

    fireEvent.change(screen.getByLabelText(/Họ và tên/i), { target: { value: "Nguyễn Văn D" } });
    fireEvent.change(screen.getByLabelText(/^Email/i), { target: { value: "d@example.com" } });
    fireEvent.change(screen.getByLabelText(/Mật khẩu/i), { target: { value: "ValidPassword123" } });

    fireEvent.click(screen.getByRole("button", { name: /Tạo tài khoản ứng viên/i }));

    expect(await screen.findByText("Mật khẩu phải có độ dài từ 8 đến 72 ký tự.")).toBeInTheDocument();
    expect(screen.getByText("Địa chỉ email không đúng định dạng.")).toBeInTheDocument();
    expect(screen.queryByText("size must be between 8 and 72")).not.toBeInTheDocument();
  });

  it("hiển thị thông báo khi email đã tồn tại (409 Conflict)", async () => {
    mockRegister.mockRejectedValue(new ApiRequestError("EMAIL_ALREADY_EXISTS", "Email is already taken", 409));

    render(<RegisterPage />);

    fireEvent.change(screen.getByLabelText(/Họ và tên/i), { target: { value: "Nguyễn Văn E" } });
    fireEvent.change(screen.getByLabelText(/^Email/i), { target: { value: "exist@example.com" } });
    fireEvent.change(screen.getByLabelText(/Mật khẩu/i), { target: { value: "ValidPass123" } });

    fireEvent.click(screen.getByRole("button", { name: /Tạo tài khoản ứng viên/i }));

    expect(
      await screen.findByText("Địa chỉ email này đã được đăng ký. Vui lòng đăng nhập hoặc dùng email khác."),
    ).toBeInTheDocument();
  });

  it("không còn render left branding panel, header cũ và subtitle", () => {
    render(<RegisterPage />);

    expect(screen.queryByText("Quản lý nhiều phiên bản CV")).not.toBeInTheDocument();
    expect(screen.queryByText("Xem kết quả khớp với yêu cầu tuyển dụng")).not.toBeInTheDocument();
    expect(screen.queryByText("Tạo tài khoản ứng viên miễn phí")).not.toBeInTheDocument();
    expect(screen.queryByText("Tạo hồ sơ ứng viên để tìm kiếm việc làm và nộp CV trực tuyến")).not.toBeInTheDocument();
    expect(screen.queryByText("Về trang chủ")).not.toBeInTheDocument();
    expect(screen.getByText("Quay lại trang chủ")).toBeInTheDocument();
  });
});
