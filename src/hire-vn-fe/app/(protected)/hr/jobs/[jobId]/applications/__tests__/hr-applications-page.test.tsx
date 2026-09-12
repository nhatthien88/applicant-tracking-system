import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import HrApplicationsPage from "../page";
import * as authContext from "@/context/auth-context";
import * as applicationService from "@/services/application-service";
import * as jobService from "@/services/job-service";
import { HrApplicationSummaryResponse } from "@/types/application";
import { JobResponse } from "@/types/job";
import { ApiRequestError } from "@/services/api";
import { createMockSession } from "@/test/test-utils";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/hr/jobs/101/applications",
}));

describe("app/hr/jobs/[jobId]/applications/page.tsx", () => {
  const mockJob: JobResponse = {
    id: 101,
    hrId: 5,
    title: "Senior Java Backend Engineer",
    description: "Mô tả công việc",
    requirements: "Yêu cầu",
    benefits: "Quyền lợi",
    location: "Hà Nội",
    deadline: "2026-12-31",
    jobStatus: "OPEN",
    version: 1,
    createdAt: "2026-09-01T08:00:00Z",
    updatedAt: "2026-09-01T08:00:00Z",
  };

  const mockApplicationsPage1: HrApplicationSummaryResponse[] = [
    {
      id: 501,
      candidateId: 10,
      candidateFullName: "Nguyễn Văn A",
      candidateEmail: "candidate1@example.com",
      resumeId: 201,
      resumeFileName: "CV_NguyenVanA.pdf",
      status: "PENDING",
      createdAt: "2026-09-07T08:00:00Z",
    },
  ];

  const mockApplicationsPage2: HrApplicationSummaryResponse[] = [
    {
      id: 502,
      candidateId: 11,
      candidateFullName: "Trần Thị B",
      candidateEmail: "candidate2@example.com",
      resumeId: 202,
      resumeFileName: "CV_TranThiB.pdf",
      status: "ACCEPTED",
      createdAt: "2026-09-07T09:00:00Z",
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

  it("hiển thị danh sách hồ sơ ứng tuyển và tiêu đề việc làm khi fetch thành công, không chứa link dead matches", async () => {
    vi.spyOn(jobService, "getHrJobById").mockResolvedValue(mockJob);
    vi.spyOn(applicationService, "getHrApplicationsByJob").mockResolvedValue({
      data: mockApplicationsPage1,
      page: 1,
      pageSize: 10,
      total: 1,
    });

    render(<HrApplicationsPage params={Promise.resolve({ jobId: "101" })} />);

    expect(await screen.findByText("Hồ sơ ứng tuyển — Senior Java Backend Engineer")).toBeInTheDocument();
    expect(screen.getByText("Nguyễn Văn A")).toBeInTheDocument();
    expect(screen.getByText("candidate1@example.com")).toBeInTheDocument();
    expect(screen.getByText("CV_NguyenVanA.pdf")).toBeInTheDocument();
    expect(screen.getByText("Chờ xử lý")).toBeInTheDocument();
    expect(screen.queryByText("Kết quả khớp")).not.toBeInTheDocument();
  });

  it("chuyển trang gửi đúng 0-based page query đến Backend và cập nhật danh sách", async () => {
    vi.spyOn(jobService, "getHrJobById").mockResolvedValue(mockJob);
    const appSpy = vi
      .spyOn(applicationService, "getHrApplicationsByJob")
      .mockResolvedValueOnce({
        data: mockApplicationsPage1,
        page: 1,
        pageSize: 10,
        total: 25,
      })
      .mockResolvedValueOnce({
        data: mockApplicationsPage2,
        page: 2,
        pageSize: 10,
        total: 25,
      });

    render(<HrApplicationsPage params={Promise.resolve({ jobId: "101" })} />);

    expect(await screen.findByText("Nguyễn Văn A")).toBeInTheDocument();
    // Verify initial call is page 0 (0-based)
    expect(appSpy).toHaveBeenCalledWith(101, 0, 10, expect.any(AbortSignal));

    // Click on page 2 in pagination
    const page2Button = screen.getByRole("button", { name: "Trang 2" });
    fireEvent.click(page2Button);

    expect(await screen.findByText("Trần Thị B")).toBeInTheDocument();
    // Verify second call is page 1 (0-based for UI page 2)
    expect(appSpy).toHaveBeenCalledWith(101, 1, 10, expect.any(AbortSignal));
  });

  it("hiển thị EmptyState khi chưa có ứng viên nào nộp hồ sơ", async () => {
    vi.spyOn(jobService, "getHrJobById").mockResolvedValue(mockJob);
    vi.spyOn(applicationService, "getHrApplicationsByJob").mockResolvedValue({
      data: [],
      page: 1,
      pageSize: 10,
      total: 0,
    });

    render(<HrApplicationsPage params={Promise.resolve({ jobId: "101" })} />);

    expect(await screen.findByText("Chưa có ứng viên nào nộp hồ sơ")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Quay lại chi tiết tin tuyển dụng" })).toBeInTheDocument();
  });

  it("hiển thị ErrorState khi API thất bại và hỗ trợ thử lại", async () => {
    vi.spyOn(jobService, "getHrJobById").mockResolvedValue(mockJob);
    vi.spyOn(applicationService, "getHrApplicationsByJob")
      .mockRejectedValueOnce(new ApiRequestError("SERVER_ERROR", "Lỗi tải hồ sơ", 500))
      .mockResolvedValueOnce({
        data: mockApplicationsPage1,
        page: 1,
        pageSize: 10,
        total: 1,
      });

    render(<HrApplicationsPage params={Promise.resolve({ jobId: "101" })} />);

    expect(await screen.findByText("Không thể tải danh sách hồ sơ ứng tuyển")).toBeInTheDocument();

    const retryBtn = screen.getByRole("button", { name: /Thử lại/i });
    fireEvent.click(retryBtn);

    expect(await screen.findByText("Nguyễn Văn A")).toBeInTheDocument();
  });

  it("hiển thị 403 Forbidden UX khi người dùng không có quyền quản lý job này", async () => {
    vi.spyOn(jobService, "getHrJobById").mockRejectedValue(new ApiRequestError("FORBIDDEN", "Forbidden", 403));
    vi.spyOn(applicationService, "getHrApplicationsByJob").mockRejectedValue(
      new ApiRequestError("FORBIDDEN", "Forbidden", 403),
    );

    render(<HrApplicationsPage params={Promise.resolve({ jobId: "101" })} />);

    expect(await screen.findByText("Không có quyền truy cập")).toBeInTheDocument();
    expect(
      screen.getByText("Bạn không có quyền quản lý hoặc xem danh sách hồ sơ ứng tuyển của vị trí này."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Về danh sách tin tuyển dụng" })).toHaveAttribute("href", "/hr/jobs");
  });

  it.each(["invalid-id", "0", "-1", "9007199254740992"])(
    "hiển thị 404 Not Found và link về /hr/jobs khi jobId không hợp lệ (%s)",
    async (invalidJobId) => {
      const jobSpy = vi.spyOn(jobService, "getHrJobById");
      const appSpy = vi.spyOn(applicationService, "getHrApplicationsByJob");

      render(<HrApplicationsPage params={Promise.resolve({ jobId: invalidJobId })} />);

      expect(await screen.findByText("Không tìm thấy tin tuyển dụng")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Về danh sách tin tuyển dụng" })).toHaveAttribute("href", "/hr/jobs");
      expect(jobSpy).not.toHaveBeenCalled();
      expect(appSpy).not.toHaveBeenCalled();
    },
  );

  it("chặn quyền và hiển thị từ chối truy cập nếu vai trò không phải HR", () => {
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

    render(<HrApplicationsPage params={Promise.resolve({ jobId: "101" })} />);

    expect(screen.getByText("Không có quyền truy cập")).toBeInTheDocument();
    expect(screen.queryByText("Hồ sơ ứng tuyển")).not.toBeInTheDocument();
  });
});
