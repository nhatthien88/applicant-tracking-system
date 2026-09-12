import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import JobDetailPage from "../page";
import * as authContext from "@/context/auth-context";
import * as jobService from "@/services/job-service";
import * as resumeService from "@/services/resume-service";
import { JobResponse } from "@/types/job";
import { ApiRequestError } from "@/services/api";
import { createMockSession } from "@/test/test-utils";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/jobs/101",
}));

describe("app/jobs/[jobId]/page.tsx", () => {
  const mockJob: JobResponse = {
    id: 101,
    hrId: 5,
    title: "Trưởng nhóm Lập trình Web",
    description: "Quản lý và phát triển hệ thống web tuyển dụng",
    requirements: "5+ năm kinh nghiệm Fullstack",
    benefits: "Thưởng cổ phần, du lịch hàng năm",
    location: "Hà Nội",
    deadline: "2026-12-31",
    jobStatus: "OPEN",
    version: 1,
    createdAt: "2026-09-01T08:00:00Z",
    updatedAt: "2026-09-01T08:00:00Z",
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    mockPush.mockReset();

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

    vi.spyOn(resumeService, "getResumes").mockResolvedValue({
      data: [],
      page: 1,
      pageSize: 10,
      total: 0,
    });
  });

  it("hiển thị chi tiết việc làm khi fetch thành công", async () => {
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

    vi.spyOn(jobService, "getCandidateJobById").mockResolvedValue(mockJob);

    render(<JobDetailPage params={Promise.resolve({ jobId: "101" })} />);

    expect(await screen.findByText("Trưởng nhóm Lập trình Web")).toBeInTheDocument();
    expect(screen.getByText("Quản lý và phát triển hệ thống web tuyển dụng")).toBeInTheDocument();
    expect(screen.getByText("5+ năm kinh nghiệm Fullstack")).toBeInTheDocument();
    expect(screen.getByText("Thưởng cổ phần, du lịch hàng năm")).toBeInTheDocument();
  });

  it("hiển thị thông báo 404 khi tin tuyển dụng không tồn tại", async () => {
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

    vi.spyOn(jobService, "getCandidateJobById").mockRejectedValue(
      new ApiRequestError("JOB_NOT_FOUND", "Không tìm thấy job", 404),
    );

    render(<JobDetailPage params={Promise.resolve({ jobId: "999" })} />);

    expect(await screen.findByText("Không tìm thấy vị trí tuyển dụng")).toBeInTheDocument();
    expect(screen.getByText("Về trang danh sách việc làm")).toBeInTheDocument();
  });

  it("chuyển hướng tới /login nếu người dùng chưa đăng nhập bấm Ứng tuyển", async () => {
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

    vi.spyOn(jobService, "getCandidateJobById").mockResolvedValue(mockJob);

    render(<JobDetailPage params={Promise.resolve({ jobId: "101" })} />);

    expect(await screen.findByText("Trưởng nhóm Lập trình Web")).toBeInTheDocument();

    // Chỉ có đúng 1 nút Ứng tuyển ngay ở header card
    expect(screen.getAllByRole("button", { name: /Ứng tuyển ngay/i })).toHaveLength(1);
    expect(screen.queryByText("Sẵn sàng ứng tuyển cho vị trí này?")).not.toBeInTheDocument();

    const applyBtn = screen.getByRole("button", { name: /Ứng tuyển ngay/i });
    fireEvent.click(applyBtn);

    expect(mockPush).toHaveBeenCalledWith("/login?redirect=%2Fjobs%2F101");
  });

  it("mở modal nộp đơn khi ứng viên đã đăng nhập bấm Ứng tuyển", async () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ userId: 10, role: "CANDIDATE", accessToken: "token" }),
      role: "CANDIDATE",
      token: "token",
      userId: 10,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    vi.spyOn(jobService, "getCandidateJobById").mockResolvedValue(mockJob);

    render(<JobDetailPage params={Promise.resolve({ jobId: "101" })} />);

    expect(await screen.findByText("Trưởng nhóm Lập trình Web")).toBeInTheDocument();

    // Chỉ có đúng 1 nút Ứng tuyển ngay ở header card
    expect(screen.getAllByRole("button", { name: /Ứng tuyển ngay/i })).toHaveLength(1);
    expect(screen.queryByText("Sẵn sàng ứng tuyển cho vị trí này?")).not.toBeInTheDocument();

    const applyButton = screen.getByRole("button", { name: /Ứng tuyển ngay/i });
    fireEvent.click(applyButton);

    expect(screen.getByRole("heading", { name: "Ứng tuyển vị trí" })).toBeInTheDocument();
  });

  it("hiển thị nút 'Vị trí đã đóng' và disabled khi job không ở trạng thái OPEN", async () => {
    vi.spyOn(jobService, "getCandidateJobById").mockResolvedValue({
      ...mockJob,
      jobStatus: "CLOSED",
    });

    render(<JobDetailPage params={Promise.resolve({ jobId: "101" })} />);

    expect(await screen.findByText("Trưởng nhóm Lập trình Web")).toBeInTheDocument();
    const closedButton = screen.getByRole("button", { name: /Vị trí đã đóng/i });
    expect(closedButton).toBeInTheDocument();
    expect(closedButton).toBeDisabled();
    expect(screen.queryByRole("button", { name: /Ứng tuyển ngay/i })).not.toBeInTheDocument();
    expect(screen.queryByText("Sẵn sàng ứng tuyển cho vị trí này?")).not.toBeInTheDocument();
  });

  it("xử lý lỗi khi jobId trên đường dẫn không phải là số hợp lệ", async () => {
    const getJobSpy = vi.spyOn(jobService, "getCandidateJobById");

    render(<JobDetailPage params={Promise.resolve({ jobId: "abc-invalid" })} />);
    expect(await screen.findByText("Không tìm thấy vị trí tuyển dụng")).toBeInTheDocument();
    expect(getJobSpy).not.toHaveBeenCalled();
  });

  it("xử lý lỗi khi jobId là số âm", async () => {
    const getJobSpy = vi.spyOn(jobService, "getCandidateJobById");

    render(<JobDetailPage params={Promise.resolve({ jobId: "-5" })} />);
    expect(await screen.findByText("Không tìm thấy vị trí tuyển dụng")).toBeInTheDocument();
    expect(getJobSpy).not.toHaveBeenCalled();
  });

  it("ẩn hoàn toàn nút Ứng tuyển khi tài khoản có vai trò HR", async () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ userId: 5, role: "HR", accessToken: "token" }),
      role: "HR",
      token: "token",
      userId: 5,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    vi.spyOn(jobService, "getCandidateJobById").mockResolvedValue(mockJob);

    render(<JobDetailPage params={Promise.resolve({ jobId: "101" })} />);

    expect(await screen.findByText("Trưởng nhóm Lập trình Web")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Ứng tuyển ngay/i })).not.toBeInTheDocument();
    expect(screen.queryByText("Sẵn sàng ứng tuyển cho vị trí này?")).not.toBeInTheDocument();
  });

  it("ẩn hoàn toàn nút Ứng tuyển khi tài khoản có vai trò ADMIN", async () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ userId: 1, role: "ADMIN", accessToken: "token" }),
      role: "ADMIN",
      token: "token",
      userId: 1,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    vi.spyOn(jobService, "getCandidateJobById").mockResolvedValue(mockJob);

    render(<JobDetailPage params={Promise.resolve({ jobId: "101" })} />);

    expect(await screen.findByText("Trưởng nhóm Lập trình Web")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Ứng tuyển ngay/i })).not.toBeInTheDocument();
    expect(screen.queryByText("Sẵn sàng ứng tuyển cho vị trí này?")).not.toBeInTheDocument();
  });
});
