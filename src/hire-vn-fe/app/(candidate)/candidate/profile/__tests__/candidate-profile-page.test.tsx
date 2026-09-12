import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import CandidateProfilePage from "../page";
import * as profileService from "@/services/profile-service";
import * as authContext from "@/context/auth-context";
import { UserProfileResponse } from "@/types/profile";
import { ApiRequestError } from "@/services/api";
import { createMockSession } from "@/test/test-utils";

const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/candidate/profile",
}));

describe("app/candidate/profile/page.tsx", () => {
  const mockProfile: UserProfileResponse = {
    userId: 10,
    email: "candidate@example.com",
    fullName: "Nguyễn Văn Ứng Viên",
    phoneNumber: "0901234567",
    location: "Hà Nội",
    personalLink: "https://linkedin.com/in/ungvien",
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    mockPush.mockReset();

    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ userId: 10, role: "CANDIDATE", accessToken: "valid-candidate-token" }),
      role: "CANDIDATE",
      token: "valid-candidate-token",
      userId: 10,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });
  });

  it("tải và hiển thị thông tin hồ sơ cá nhân khi fetch thành công", async () => {
    vi.spyOn(profileService, "getProfile").mockResolvedValue(mockProfile);

    render(<CandidateProfilePage />);

    expect(await screen.findByText("Cài đặt hồ sơ cá nhân")).toBeInTheDocument();
    expect(screen.getByLabelText(/Địa chỉ Email/i)).toHaveValue("candidate@example.com");
    expect(screen.getByLabelText(/Họ và tên/i)).toHaveValue("Nguyễn Văn Ứng Viên");
    expect(screen.getByLabelText(/Số điện thoại/i)).toHaveValue("0901234567");
    expect(screen.getByLabelText(/Địa điểm/i)).toHaveValue("Hà Nội");
    expect(screen.getByLabelText(/Liên kết cá nhân/i)).toHaveValue("https://linkedin.com/in/ungvien");
  });

  it("hiển thị ErrorState khi fetch thất bại và hỗ trợ nút Thử lại", async () => {
    vi.spyOn(profileService, "getProfile")
      .mockRejectedValueOnce(new ApiRequestError("SERVER_ERROR", "Internal crash", 500))
      .mockResolvedValueOnce(mockProfile);

    render(<CandidateProfilePage />);

    expect(await screen.findByText("Không thể tải thông tin hồ sơ cá nhân. Vui lòng thử lại sau.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }));

    expect(await screen.findByText("Cài đặt hồ sơ cá nhân")).toBeInTheDocument();
    expect(screen.getByLabelText(/Họ và tên/i)).toHaveValue("Nguyễn Văn Ứng Viên");
  });

  it("cho phép người dùng chỉnh sửa thông tin, gửi cập nhật và hiển thị thông báo thành công", async () => {
    vi.spyOn(profileService, "getProfile").mockResolvedValue(mockProfile);

    const updatedProfile: UserProfileResponse = {
      ...mockProfile,
      fullName: "Nguyễn Văn Đã Cập Nhật",
      location: "Đà Nẵng",
    };

    const updateSpy = vi.spyOn(profileService, "updateProfile").mockResolvedValue(updatedProfile);

    render(<CandidateProfilePage />);

    expect(await screen.findByText("Cài đặt hồ sơ cá nhân")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Họ và tên/i), { target: { value: "Nguyễn Văn Đã Cập Nhật" } });
    fireEvent.change(screen.getByLabelText(/Địa điểm/i), { target: { value: "Đà Nẵng" } });

    fireEvent.click(screen.getByRole("button", { name: /Lưu thay đổi/i }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith({
        fullName: "Nguyễn Văn Đã Cập Nhật",
        phoneNumber: "0901234567",
        location: "Đà Nẵng",
        personalLink: "https://linkedin.com/in/ungvien",
      });
      expect(screen.getByText("Cập nhật thông tin hồ sơ cá nhân thành công!")).toBeInTheDocument();
    });
  });
});
