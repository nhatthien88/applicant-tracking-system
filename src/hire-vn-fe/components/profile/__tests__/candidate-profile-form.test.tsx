import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { CandidateProfileForm } from "../candidate-profile-form";
import * as profileService from "@/services/profile-service";
import { UserProfileResponse } from "@/types/profile";
import { ApiRequestError } from "@/services/api";

describe("components/profile/candidate-profile-form.tsx", () => {
  const mockInitialProfile: UserProfileResponse = {
    userId: 10,
    email: "candidate@example.com",
    fullName: "Nguyễn Văn Ban Đầu",
    phoneNumber: "0901234567",
    location: "Hà Nội",
    personalLink: "https://linkedin.com/in/bandau",
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("render đúng dữ liệu hồ sơ ban đầu và trường Email bị khóa chỉ đọc", () => {
    render(<CandidateProfileForm initialProfile={mockInitialProfile} />);

    const emailInput = screen.getByLabelText(/Địa chỉ Email/i);
    expect(emailInput).toHaveValue("candidate@example.com");
    expect(emailInput).toHaveAttribute("readonly");
    expect(emailInput).toBeDisabled();

    expect(screen.getByLabelText(/Họ và tên/i)).toHaveValue("Nguyễn Văn Ban Đầu");
    expect(screen.getByLabelText(/Số điện thoại/i)).toHaveValue("0901234567");
    expect(screen.getByLabelText(/Địa điểm/i)).toHaveValue("Hà Nội");
    expect(screen.getByLabelText(/Liên kết cá nhân/i)).toHaveValue("https://linkedin.com/in/bandau");
  });

  it("hiển thị lỗi validation khi xóa trắng họ và tên", async () => {
    render(<CandidateProfileForm initialProfile={mockInitialProfile} />);

    fireEvent.change(screen.getByLabelText(/Họ và tên/i), { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: /Lưu thay đổi/i }));

    expect(await screen.findByText("Vui lòng nhập họ và tên của bạn")).toBeInTheDocument();
  });

  it("hiển thị lỗi khi họ và tên vượt quá 255 ký tự", async () => {
    render(<CandidateProfileForm initialProfile={mockInitialProfile} />);

    fireEvent.change(screen.getByLabelText(/Họ và tên/i), { target: { value: "A".repeat(256) } });
    fireEvent.click(screen.getByRole("button", { name: /Lưu thay đổi/i }));

    expect(await screen.findByText("Họ và tên không được vượt quá 255 ký tự")).toBeInTheDocument();
  });

  it("cập nhật thông tin thành công và hiển thị thông báo thành công", async () => {
    const updatedProfile: UserProfileResponse = {
      ...mockInitialProfile,
      fullName: "Nguyễn Văn Đã Cập Nhật",
      phoneNumber: "0987654321",
      location: "Đà Nẵng",
      personalLink: "https://github.com/nguyenvana",
    };

    const updateSpy = vi.spyOn(profileService, "updateProfile").mockResolvedValue(updatedProfile);
    const onSuccessMock = vi.fn();

    render(<CandidateProfileForm initialProfile={mockInitialProfile} onSuccess={onSuccessMock} />);

    fireEvent.change(screen.getByLabelText(/Họ và tên/i), { target: { value: "Nguyễn Văn Đã Cập Nhật" } });
    fireEvent.change(screen.getByLabelText(/Số điện thoại/i), { target: { value: "0987654321" } });
    fireEvent.change(screen.getByLabelText(/Địa điểm/i), { target: { value: "Đà Nẵng" } });
    fireEvent.change(screen.getByLabelText(/Liên kết cá nhân/i), {
      target: { value: "https://github.com/nguyenvana" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Lưu thay đổi/i }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith({
        fullName: "Nguyễn Văn Đã Cập Nhật",
        phoneNumber: "0987654321",
        location: "Đà Nẵng",
        personalLink: "https://github.com/nguyenvana",
      });
      expect(screen.getByText("Cập nhật thông tin hồ sơ cá nhân thành công!")).toBeInTheDocument();
      expect(onSuccessMock).toHaveBeenCalledWith(updatedProfile);
    });
  });

  it("chuyển đổi lỗi validation Backend thành thông báo tiếng Việt", async () => {
    vi.spyOn(profileService, "updateProfile").mockRejectedValue(
      new ApiRequestError("VALIDATION_FAILED", "Validation failed", 400, [
        { field: "fullName", issue: "size must be between 2 and 255" },
        { field: "phoneNumber", issue: "size must be between 0 and 255" },
      ]),
    );

    render(<CandidateProfileForm initialProfile={mockInitialProfile} />);

    fireEvent.click(screen.getByRole("button", { name: /Lưu thay đổi/i }));

    expect(await screen.findByText("Họ và tên phải có độ dài từ 2 đến 255 ký tự.")).toBeInTheDocument();
    expect(screen.getByText("Số điện thoại không được vượt quá 255 ký tự.")).toBeInTheDocument();
  });
});
