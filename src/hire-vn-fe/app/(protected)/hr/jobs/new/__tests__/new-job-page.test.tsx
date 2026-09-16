import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import NewHrJobPage from "../page";
import * as authContext from "@/context/auth-context";
import * as jobService from "@/services/job-service";
import { JobResponse } from "@/types/job";
import { createMockSession } from "@/test/test-utils";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/hr/jobs/new",
}));

describe("app/hr/jobs/new/page.tsx", () => {
  const mockCreatedJob: JobResponse = {
    id: 105,
    hrId: 5,
    title: "AI Engineer",
    description: "Nghiên cứu mô hình AI",
    requirements: "Python, PyTorch",
    benefits: "Thưởng công nghệ",
    location: "TP. Hồ Chí Minh",
    deadline: "2026-11-30",
    jobStatus: "DRAFT",
    version: 1,
    createdAt: "2026-09-07T08:00:00Z",
    updatedAt: "2026-09-07T08:00:00Z",
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    mockPush.mockReset();

    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ userId: 5, role: "HR", accessToken: "dummy" }),
      role: "HR",
      token: "dummy",
      userId: 5,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });
  });

  it("render form tạo tin và điều hướng về trang chi tiết khi tạo thành công", async () => {
    const createSpy = vi.spyOn(jobService, "createHrJob").mockResolvedValue(mockCreatedJob);

    render(<NewHrJobPage />);

    expect(screen.getByText("Tạo tin tuyển dụng mới")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Tiêu đề công việc/i), { target: { value: "AI Engineer" } });
    fireEvent.change(screen.getByLabelText(/Địa điểm làm việc/i), {
      target: { value: "TP. Hồ Chí Minh" },
    });
    fireEvent.change(screen.getByLabelText(/Hạn nộp hồ sơ/i), { target: { value: "2026-11-30" } });
    fireEvent.change(screen.getByLabelText(/Mô tả công việc/i), {
      target: { value: "Nghiên cứu mô hình AI" },
    });
    fireEvent.change(screen.getByLabelText(/Yêu cầu ứng viên/i), {
      target: { value: "Python, PyTorch" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Đăng tin tuyển dụng/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith({
        title: "AI Engineer",
        location: "TP. Hồ Chí Minh",
        deadline: "2026-11-30",
        description: "Nghiên cứu mô hình AI",
        requirements: "Python, PyTorch",
        benefits: undefined,
      });
      expect(mockPush).toHaveBeenCalledWith("/hr/jobs/105");
    });
  });

  it("điều hướng về danh sách tin khi bấm Hủy bỏ", () => {
    render(<NewHrJobPage />);

    const cancelBtn = screen.getByRole("button", { name: /Hủy bỏ/i });
    fireEvent.click(cancelBtn);

    expect(mockPush).toHaveBeenCalledWith("/hr/jobs");
  });
});
