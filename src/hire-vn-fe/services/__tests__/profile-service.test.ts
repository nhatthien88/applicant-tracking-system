import { describe, it, expect, vi, beforeEach } from "vitest";
import * as apiModule from "../api";
import { getProfile, updateProfile } from "../profile-service";
import { UserProfileResponse, UpdateProfileRequest } from "@/types/profile";

describe("services/profile-service.ts", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("gọi GET /api/v1/users/me/profile và trả về dữ liệu profile", async () => {
    const mockProfile: UserProfileResponse = {
      userId: 10,
      email: "candidate@example.com",
      fullName: "Nguyễn Văn Ứng Viên",
      phoneNumber: "0901234567",
      location: "Hà Nội",
      personalLink: "https://linkedin.com/in/ungvien",
    };

    const apiSpy = vi.spyOn(apiModule, "apiRequest").mockResolvedValue(mockProfile);

    const controller = new AbortController();
    const result = await getProfile(controller.signal);

    expect(apiSpy).toHaveBeenCalledWith("/api/v1/users/me/profile", {
      signal: controller.signal,
    });
    expect(result).toEqual(mockProfile);
  });

  it("gọi PATCH /api/v1/users/me/profile với body và trả về profile đã cập nhật", async () => {
    const updatePayload: UpdateProfileRequest = {
      fullName: "Nguyễn Văn Đã Đổi Tên",
      phoneNumber: "0988888888",
      location: "Hồ Chí Minh",
      personalLink: "https://github.com/ungvien",
    };

    const updatedProfile: UserProfileResponse = {
      userId: 10,
      email: "candidate@example.com",
      fullName: "Nguyễn Văn Đã Đổi Tên",
      phoneNumber: "0988888888",
      location: "Hồ Chí Minh",
      personalLink: "https://github.com/ungvien",
    };

    const apiSpy = vi.spyOn(apiModule, "apiRequest").mockResolvedValue(updatedProfile);

    const controller = new AbortController();
    const result = await updateProfile(updatePayload, controller.signal);

    expect(apiSpy).toHaveBeenCalledWith("/api/v1/users/me/profile", {
      method: "PATCH",
      body: updatePayload,
      signal: controller.signal,
    });
    expect(result).toEqual(updatedProfile);
  });
});
