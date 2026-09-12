import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import HrJobsPage from "../page";
import * as authContext from "@/context/auth-context";
import * as jobService from "@/services/job-service";
import { JobResponse } from "@/types/job";
import { ApiRequestError } from "@/services/api";
import { createMockSession } from "@/test/test-utils";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/hr/jobs",
}));

describe("app/hr/jobs/page.tsx", () => {
  const mockJobs: JobResponse[] = [
    {
      id: 101,
      hrId: 5,
      title: "Senior Java Backend Engineer",
      description: "Phát triển hệ thống microservices",
      requirements: "3+ năm kinh nghiệm Java",
      benefits: "Lương thưởng cạnh tranh",
      location: "Hà Nội",
      deadline: "2026-12-31",
      jobStatus: "OPEN",
      version: 1,
      createdAt: "2026-09-01T08:00:00Z",
      updatedAt: "2026-09-01T08:00:00Z",
    },
  ];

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

  it("hiển thị danh sách tin tuyển dụng khi fetch thành công", async () => {
    vi.spyOn(jobService, "getHrJobs").mockResolvedValue({
      data: mockJobs,
      page: 1,
      pageSize: 10,
      total: 1,
    });

    render(<HrJobsPage />);

    expect(await screen.findByText("Senior Java Backend Engineer")).toBeInTheDocument();
    expect(screen.getByText("#101")).toBeInTheDocument();
    expect(screen.getByText("Đang tuyển")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Tạo tin tuyển dụng mới/i })).toBeInTheDocument();
  });

  it("hiển thị EmptyState khi chưa có tin tuyển dụng nào", async () => {
    vi.spyOn(jobService, "getHrJobs").mockResolvedValue({
      data: [],
      page: 1,
      pageSize: 10,
      total: 0,
    });

    render(<HrJobsPage />);

    expect(await screen.findByText("Chưa có tin tuyển dụng nào")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Tạo tin tuyển dụng đầu tiên/i })).toBeInTheDocument();
  });

  it("hiển thị ErrorState khi API thất bại và cho phép thử lại", async () => {
    vi.spyOn(jobService, "getHrJobs")
      .mockRejectedValueOnce(new ApiRequestError("SERVER_ERROR", "Lỗi tải danh sách tin", 500))
      .mockResolvedValueOnce({
        data: mockJobs,
        page: 1,
        pageSize: 10,
        total: 1,
      });

    render(<HrJobsPage />);

    expect(await screen.findByText("Không thể tải danh sách tin tuyển dụng")).toBeInTheDocument();

    const retryBtn = screen.getByRole("button", { name: /Thử lại/i });
    fireEvent.click(retryBtn);

    expect(await screen.findByText("Senior Java Backend Engineer")).toBeInTheDocument();
  });

  it("hiển thị ErrorState 'Không có quyền truy cập' khi API trả lỗi 403", async () => {
    vi.spyOn(jobService, "getHrJobs").mockRejectedValue(new ApiRequestError("FORBIDDEN", "Forbidden access", 403));

    render(<HrJobsPage />);

    expect(await screen.findByText("Không có quyền truy cập")).toBeInTheDocument();
    expect(screen.getByText("Bạn không có quyền quản lý hoặc xem danh sách tin tuyển dụng này.")).toBeInTheDocument();
  });

  it("chặn quyền và hiển thị thông báo từ chối truy cập nếu vai trò không phải HR", () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ userId: 10, role: "CANDIDATE", accessToken: "dummy" }),
      role: "CANDIDATE",
      token: "dummy",
      userId: 10,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    render(<HrJobsPage />);

    expect(screen.getByText("Không có quyền truy cập")).toBeInTheDocument();
    expect(screen.queryByText("Senior Java Backend Engineer")).not.toBeInTheDocument();
  });
});
