import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import JobsPage from "../page";
import * as authContext from "@/context/auth-context";
import * as jobService from "@/services/job-service";
import { JobResponse } from "@/types/job";
import { PageResponse } from "@/types/api";
import { ApiRequestError } from "@/services/api";
import { createMockSession } from "@/test/test-utils";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
  usePathname: () => "/jobs",
}));

describe("app/jobs/page.tsx", () => {
  const mockJobs: JobResponse[] = [
    {
      id: 1,
      hrId: 10,
      title: "Kỹ sư Backend Golang",
      description: "Xây dựng hệ thống hiệu năng cao",
      requirements: "2+ năm Go",
      benefits: "Lương hấp dẫn",
      location: "Hà Nội",
      deadline: "2026-10-31",
      jobStatus: "OPEN",
      version: 1,
      createdAt: "2026-09-01T08:00:00Z",
      updatedAt: "2026-09-01T08:00:00Z",
    },
    {
      id: 2,
      hrId: 10,
      title: "Chuyên viên QA/QC",
      description: "Kiểm thử tự động và thủ công",
      requirements: "Kinh nghiệm Selenium, Playwright",
      benefits: "Đầy đủ chế độ",
      location: "TP. Hồ Chí Minh",
      deadline: "2026-11-15",
      jobStatus: "OPEN",
      version: 1,
      createdAt: "2026-09-01T08:00:00Z",
      updatedAt: "2026-09-01T08:00:00Z",
    },
  ];

  const mockPageResponse: PageResponse<JobResponse> = {
    data: mockJobs,
    page: 1,
    pageSize: 10,
    total: 2,
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: null,
      role: null,
      token: null,
      userId: null,
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });
  });

  it("hiển thị trạng thái empty khi không có việc làm nào", async () => {
    vi.spyOn(jobService, "getCandidateJobs").mockResolvedValue({
      data: [],
      page: 1,
      pageSize: 10,
      total: 0,
    });

    render(<JobsPage />);

    expect(screen.getByText("Đang tải danh sách việc làm...")).toBeInTheDocument();
    expect(await screen.findByText("Hiện chưa có vị trí tuyển dụng nào")).toBeInTheDocument();
  });

  it("hiển thị danh sách các vị trí tuyển dụng khi có dữ liệu", async () => {
    vi.spyOn(jobService, "getCandidateJobs").mockResolvedValue(mockPageResponse);

    render(<JobsPage />);

    expect(await screen.findByText("Kỹ sư Backend Golang")).toBeInTheDocument();
    expect(screen.getByText("Chuyên viên QA/QC")).toBeInTheDocument();
    expect(screen.getByText("31/10/2026")).toBeInTheDocument();
  });

  it("hiển thị lỗi khi API thất bại và cho phép thử lại", async () => {
    vi.spyOn(jobService, "getCandidateJobs")
      .mockRejectedValueOnce(new ApiRequestError("SERVER_ERROR", "Lỗi máy chủ", 500))
      .mockResolvedValueOnce(mockPageResponse);

    render(<JobsPage />);

    expect(await screen.findByText("Không thể tải danh sách việc làm")).toBeInTheDocument();

    const retryBtn = screen.getByRole("button", { name: /Thử lại/i });
    fireEvent.click(retryBtn);

    expect(await screen.findByText("Kỹ sư Backend Golang")).toBeInTheDocument();
  });

  it("hiển thị nút Hồ sơ CV của tôi khi người dùng đã đăng nhập với vai trò CANDIDATE", async () => {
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

    vi.spyOn(jobService, "getCandidateJobs").mockResolvedValue(mockPageResponse);

    render(<JobsPage />);

    expect(await screen.findByText("Hồ sơ CV của tôi")).toBeInTheDocument();
  });

  it("chuyển trang pagination gọi getCandidateJobs với page 0-based chính xác", async () => {
    // Giả lập 25 items -> 3 trang (page 1 trả 10, page 2 trả 10, page 3 trả 5)
    const page1Response: PageResponse<JobResponse> = {
      data: mockJobs,
      page: 1,
      pageSize: 10,
      total: 25,
    };

    const page2Job: JobResponse = {
      id: 3,
      hrId: 10,
      title: "Kỹ sư DevOps AWS",
      description: "Quản lý hạ tầng CI/CD",
      requirements: "Docker, Kubernetes, Terraform",
      benefits: "Lương thưởng cạnh tranh",
      location: "Đà Nẵng",
      deadline: "2026-12-01",
      jobStatus: "OPEN",
      version: 1,
      createdAt: "2026-09-01T08:00:00Z",
      updatedAt: "2026-09-01T08:00:00Z",
    };

    const page2Response: PageResponse<JobResponse> = {
      data: [page2Job],
      page: 2,
      pageSize: 10,
      total: 25,
    };

    const getJobsSpy = vi
      .spyOn(jobService, "getCandidateJobs")
      .mockResolvedValueOnce(page1Response)
      .mockResolvedValueOnce(page2Response);

    render(<JobsPage />);

    // Đợi trang 1 render
    expect(await screen.findByText("Kỹ sư Backend Golang")).toBeInTheDocument();
    expect(getJobsSpy).toHaveBeenNthCalledWith(1, 0, 10, expect.any(AbortSignal));

    // Tìm và bấm nút chuyển sang Trang 2
    const page2Button = screen.getByRole("button", { name: "Trang 2" });
    fireEvent.click(page2Button);

    // Kiểm tra API được gọi với page = 1 (0-based) và hiển thị job của trang 2
    expect(await screen.findByText("Kỹ sư DevOps AWS")).toBeInTheDocument();
    expect(getJobsSpy).toHaveBeenNthCalledWith(2, 1, 10, expect.any(AbortSignal));
  });
});
