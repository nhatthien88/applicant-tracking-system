import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import CandidateApplicationsPage from "../page";
import * as authContext from "@/context/auth-context";
import * as applicationService from "@/services/application-service";
import { CandidateApplicationSummaryResponse } from "@/types/application";
import { PageResponse } from "@/types/api";
import { ApiRequestError } from "@/services/api";
import { createMockSession } from "@/test/test-utils";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
  usePathname: () => "/candidate/applications",
}));

describe("app/candidate/applications/page.tsx", () => {
  const mockApplications: CandidateApplicationSummaryResponse[] = [
    {
      id: 501,
      job: { id: 101, title: "Kỹ sư Backend Golang" },
      resumeId: 201,
      resumeFileName: "CV_Golang_2026.pdf",
      status: "PENDING",
      createdAt: "2026-09-01T08:00:00Z",
      updatedAt: "2026-09-01T08:00:00Z",
    },
    {
      id: 502,
      job: { id: 102, title: "Chuyên viên QA/QC" },
      resumeId: 202,
      resumeFileName: "CV_QAQC_2026.pdf",
      status: "ACCEPTED",
      createdAt: "2026-09-02T08:00:00Z",
      updatedAt: "2026-09-03T08:00:00Z",
    },
  ];

  const mockPageResponse: PageResponse<CandidateApplicationSummaryResponse> = {
    data: mockApplications,
    page: 1,
    pageSize: 10,
    total: 2,
  };

  beforeEach(() => {
    vi.restoreAllMocks();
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
  });

  it("hiển thị trạng thái empty khi ứng viên chưa có đơn ứng tuyển nào", async () => {
    vi.spyOn(applicationService, "getCandidateApplications").mockResolvedValue({
      data: [],
      page: 1,
      pageSize: 10,
      total: 0,
    });

    render(<CandidateApplicationsPage />);

    expect(screen.getByText("Đang tải danh sách đơn ứng tuyển...")).toBeInTheDocument();
    expect(await screen.findByText("Bạn chưa có đơn ứng tuyển nào")).toBeInTheDocument();
    expect(screen.getByText("Khám phá việc làm ngay")).toBeInTheDocument();
  });

  it("hiển thị danh sách các đơn ứng tuyển khi có dữ liệu", async () => {
    vi.spyOn(applicationService, "getCandidateApplications").mockResolvedValue(mockPageResponse);

    render(<CandidateApplicationsPage />);

    expect(await screen.findByText("Kỹ sư Backend Golang")).toBeInTheDocument();
    expect(screen.getByText("Chuyên viên QA/QC")).toBeInTheDocument();
    expect(screen.getByText("CV_Golang_2026.pdf")).toBeInTheDocument();
    expect(screen.getByText("Chờ xử lý")).toBeInTheDocument();
    expect(screen.getByText("Được chấp nhận")).toBeInTheDocument();
  });

  it("hiển thị lỗi khi API thất bại và cho phép thử lại", async () => {
    vi.spyOn(applicationService, "getCandidateApplications")
      .mockRejectedValueOnce(new ApiRequestError("SERVER_ERROR", "Lỗi máy chủ", 500))
      .mockResolvedValueOnce(mockPageResponse);

    render(<CandidateApplicationsPage />);

    expect(await screen.findByText("Không thể tải danh sách đơn ứng tuyển")).toBeInTheDocument();

    const retryBtn = screen.getByRole("button", { name: /Thử lại/i });
    fireEvent.click(retryBtn);

    expect(await screen.findByText("Kỹ sư Backend Golang")).toBeInTheDocument();
  });

  it("hiển thị thông báo không có quyền truy cập khi API trả về 403 Forbidden", async () => {
    vi.spyOn(applicationService, "getCandidateApplications").mockRejectedValue(
      new ApiRequestError("FORBIDDEN", "Forbidden", 403),
    );

    render(<CandidateApplicationsPage />);

    expect(await screen.findByText("Không có quyền truy cập")).toBeInTheDocument();
    expect(screen.getByText("Bạn không có quyền xem danh sách đơn ứng tuyển này.")).toBeInTheDocument();
  });

  it("chuyển trang pagination gọi getCandidateApplications với page 0-based chính xác", async () => {
    const page1Response: PageResponse<CandidateApplicationSummaryResponse> = {
      data: mockApplications,
      page: 1,
      pageSize: 10,
      total: 25,
    };

    const page2App: CandidateApplicationSummaryResponse = {
      id: 503,
      job: { id: 103, title: "Kỹ sư DevOps Cloud" },
      resumeId: 201,
      resumeFileName: "CV_Golang_2026.pdf",
      status: "REJECTED",
      createdAt: "2026-09-04T08:00:00Z",
      updatedAt: "2026-09-05T08:00:00Z",
    };

    const page2Response: PageResponse<CandidateApplicationSummaryResponse> = {
      data: [page2App],
      page: 2,
      pageSize: 10,
      total: 25,
    };

    const getAppsSpy = vi
      .spyOn(applicationService, "getCandidateApplications")
      .mockResolvedValueOnce(page1Response)
      .mockResolvedValueOnce(page2Response);

    render(<CandidateApplicationsPage />);

    // Đợi trang 1 render
    expect(await screen.findByText("Kỹ sư Backend Golang")).toBeInTheDocument();
    expect(getAppsSpy).toHaveBeenNthCalledWith(1, 0, 10, expect.any(AbortSignal));

    // Bấm chuyển sang Trang 2
    const page2Button = screen.getByRole("button", { name: "Trang 2" });
    fireEvent.click(page2Button);

    // Kiểm tra API được gọi với page = 1 (0-based) và hiển thị đơn của trang 2
    expect(await screen.findByText("Kỹ sư DevOps Cloud")).toBeInTheDocument();
    expect(getAppsSpy).toHaveBeenNthCalledWith(2, 1, 10, expect.any(AbortSignal));
  });
});
