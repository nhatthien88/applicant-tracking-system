import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { CreateStaffModal } from "../create-staff-modal";
import * as adminService from "@/services/admin-service";
import { ApiRequestError } from "@/services/api";

describe("components/admin/create-staff-modal", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("không render modal khi isOpen = false", () => {
    const onClose = vi.fn();
    const onSuccess = vi.fn();
    render(<CreateStaffModal isOpen={false} onClose={onClose} onSuccess={onSuccess} />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("chỉ cho phép chọn vai trò HR hoặc INTERVIEWER (không có ADMIN hoặc CANDIDATE)", () => {
    const onClose = vi.fn();
    const onSuccess = vi.fn();
    render(<CreateStaffModal isOpen={true} onClose={onClose} onSuccess={onSuccess} />);

    const roleSelect = screen.getByLabelText(/Vai trò nhân sự/i) as HTMLSelectElement;
    expect(roleSelect).toBeInTheDocument();

    const options = Array.from(roleSelect.options).map((opt) => opt.value);
    expect(options).toEqual(["HR", "INTERVIEWER"]);
    expect(options).not.toContain("ADMIN");
    expect(options).not.toContain("CANDIDATE");
  });

  it("hiển thị lỗi client validation khi submit form để trống hoặc sai định dạng", async () => {
    const onClose = vi.fn();
    const onSuccess = vi.fn();
    render(<CreateStaffModal isOpen={true} onClose={onClose} onSuccess={onSuccess} />);

    fireEvent.click(screen.getByRole("button", { name: /Tạo tài khoản/i }));

    expect(screen.getByText("Họ và tên không được để trống.")).toBeInTheDocument();
    expect(screen.getByText("Email không được để trống.")).toBeInTheDocument();
    expect(screen.getByText("Mật khẩu không được để trống.")).toBeInTheDocument();

    // Nhập email sai và mật khẩu ngắn < 8 ký tự
    fireEvent.change(screen.getByLabelText(/Họ và tên/i), { target: { value: "Nguyễn Văn Test" } });
    fireEvent.change(screen.getByLabelText(/Địa chỉ Email/i), { target: { value: "invalid-email" } });
    fireEvent.change(screen.getByLabelText(/Mật khẩu khởi tạo/i), { target: { value: "12345" } });

    fireEvent.click(screen.getByRole("button", { name: /Tạo tài khoản/i }));

    expect(screen.queryByText("Họ và tên không được để trống.")).not.toBeInTheDocument();
    expect(screen.getByText("Địa chỉ email không đúng định dạng.")).toBeInTheDocument();
    expect(screen.getByText("Mật khẩu phải từ 8 đến 72 ký tự.")).toBeInTheDocument();
  });

  it("tạo thành công tài khoản HR, gọi API đúng payload và kích hoạt onSuccess", async () => {
    const onClose = vi.fn();
    const onSuccess = vi.fn();
    const createSpy = vi.spyOn(adminService, "createStaffUser").mockResolvedValue({
      id: 10,
      email: "hr.new@hirevn.com",
      fullName: "Nguyễn Văn HR Mới",
      role: "HR",
      active: true,
      createdAt: "2026-09-07T12:00:00Z",
    });

    render(<CreateStaffModal isOpen={true} onClose={onClose} onSuccess={onSuccess} />);

    fireEvent.change(screen.getByLabelText(/Họ và tên/i), { target: { value: "Nguyễn Văn HR Mới" } });
    fireEvent.change(screen.getByLabelText(/Địa chỉ Email/i), { target: { value: "hr.new@hirevn.com" } });
    fireEvent.change(screen.getByLabelText(/Mật khẩu khởi tạo/i), { target: { value: "SecurePass123" } });
    fireEvent.change(screen.getByLabelText(/Vai trò nhân sự/i), { target: { value: "HR" } });

    fireEvent.click(screen.getByRole("button", { name: /Tạo tài khoản/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith({
        fullName: "Nguyễn Văn HR Mới",
        email: "hr.new@hirevn.com",
        password: "SecurePass123",
        role: "HR",
      });
      expect(onSuccess).toHaveBeenCalled();
    });
  });

  it("tạo thành công tài khoản INTERVIEWER khi chọn vai trò Giám khảo", async () => {
    const onClose = vi.fn();
    const onSuccess = vi.fn();
    const createSpy = vi.spyOn(adminService, "createStaffUser").mockResolvedValue({
      id: 11,
      email: "interviewer.new@hirevn.com",
      fullName: "Trần Thị Giám Khảo",
      role: "INTERVIEWER",
      active: true,
      createdAt: "2026-09-07T12:00:00Z",
    });

    render(<CreateStaffModal isOpen={true} onClose={onClose} onSuccess={onSuccess} />);

    fireEvent.change(screen.getByLabelText(/Họ và tên/i), { target: { value: "Trần Thị Giám Khảo" } });
    fireEvent.change(screen.getByLabelText(/Địa chỉ Email/i), { target: { value: "interviewer.new@hirevn.com" } });
    fireEvent.change(screen.getByLabelText(/Mật khẩu khởi tạo/i), { target: { value: "SecurePass456" } });
    fireEvent.change(screen.getByLabelText(/Vai trò nhân sự/i), { target: { value: "INTERVIEWER" } });

    fireEvent.click(screen.getByRole("button", { name: /Tạo tài khoản/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith({
        fullName: "Trần Thị Giám Khảo",
        email: "interviewer.new@hirevn.com",
        password: "SecurePass456",
        role: "INTERVIEWER",
      });
      expect(onSuccess).toHaveBeenCalled();
    });
  });

  it("xóa sạch state mật khẩu và dữ liệu form khi đóng modal hoặc bấm Hủy bỏ", () => {
    const onClose = vi.fn();
    const onSuccess = vi.fn();
    const { rerender } = render(<CreateStaffModal isOpen={true} onClose={onClose} onSuccess={onSuccess} />);

    fireEvent.change(screen.getByLabelText(/Họ và tên/i), { target: { value: "Nguyễn Văn A" } });
    fireEvent.change(screen.getByLabelText(/Mật khẩu khởi tạo/i), { target: { value: "SecretPassword123" } });

    fireEvent.click(screen.getByRole("button", { name: /Hủy bỏ/i }));
    expect(onClose).toHaveBeenCalled();

    // Mở lại modal
    rerender(<CreateStaffModal isOpen={true} onClose={onClose} onSuccess={onSuccess} />);
    expect((screen.getByLabelText(/Mật khẩu khởi tạo/i) as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText(/Họ và tên/i) as HTMLInputElement).value).toBe("");
  });

  it("hiển thị thông báo tiếng Việt khi gặp lỗi 409 Conflict mà không echo lộ email", async () => {
    const onClose = vi.fn();
    const onSuccess = vi.fn();
    vi.spyOn(adminService, "createStaffUser").mockRejectedValue(
      new ApiRequestError("CONFLICT", "Email already exists: hr@hirevn.com", 409),
    );

    render(<CreateStaffModal isOpen={true} onClose={onClose} onSuccess={onSuccess} />);

    fireEvent.change(screen.getByLabelText(/Họ và tên/i), { target: { value: "Nguyễn Văn HR" } });
    fireEvent.change(screen.getByLabelText(/Địa chỉ Email/i), { target: { value: "hr@hirevn.com" } });
    fireEvent.change(screen.getByLabelText(/Mật khẩu khởi tạo/i), { target: { value: "Password123" } });

    fireEvent.click(screen.getByRole("button", { name: /Tạo tài khoản/i }));

    await waitFor(() => {
      expect(
        screen.getByText("Email này đã được sử dụng trong hệ thống. Vui lòng sử dụng địa chỉ email khác."),
      ).toBeInTheDocument();
      expect(screen.queryByText(/Email already exists/i)).not.toBeInTheDocument();
    });
  });

  it("hiển thị thông báo tiếng Việt khi gặp lỗi 403 Forbidden / Access Denied", async () => {
    const onClose = vi.fn();
    const onSuccess = vi.fn();
    vi.spyOn(adminService, "createStaffUser").mockRejectedValue(
      new ApiRequestError("ACCESS_DENIED", "Access is denied", 403),
    );

    render(<CreateStaffModal isOpen={true} onClose={onClose} onSuccess={onSuccess} />);

    fireEvent.change(screen.getByLabelText(/Họ và tên/i), { target: { value: "Nguyễn Văn HR" } });
    fireEvent.change(screen.getByLabelText(/Địa chỉ Email/i), { target: { value: "hr@hirevn.com" } });
    fireEvent.change(screen.getByLabelText(/Mật khẩu khởi tạo/i), { target: { value: "Password123" } });

    fireEvent.click(screen.getByRole("button", { name: /Tạo tài khoản/i }));

    await waitFor(() => {
      expect(screen.getByText("Bạn không có quyền quản trị để thực hiện thao tác này.")).toBeInTheDocument();
    });
  });

  it("hiển thị thông báo tiếng Việt khi gặp lỗi mạng kết nối máy chủ", async () => {
    const onClose = vi.fn();
    const onSuccess = vi.fn();
    vi.spyOn(adminService, "createStaffUser").mockRejectedValue(new Error("Network connection error"));

    render(<CreateStaffModal isOpen={true} onClose={onClose} onSuccess={onSuccess} />);

    fireEvent.change(screen.getByLabelText(/Họ và tên/i), { target: { value: "Nguyễn Văn HR" } });
    fireEvent.change(screen.getByLabelText(/Địa chỉ Email/i), { target: { value: "hr@hirevn.com" } });
    fireEvent.change(screen.getByLabelText(/Mật khẩu khởi tạo/i), { target: { value: "Password123" } });

    fireEvent.click(screen.getByRole("button", { name: /Tạo tài khoản/i }));

    await waitFor(() => {
      expect(screen.getByText("Không thể kết nối đến máy chủ. Vui lòng thử lại sau.")).toBeInTheDocument();
    });
  });
});
