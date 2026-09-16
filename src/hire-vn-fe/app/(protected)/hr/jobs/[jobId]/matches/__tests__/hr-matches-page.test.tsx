import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import HrMatchesPage from "../page";
import * as authContext from "@/context/auth-context";
import * as jobService from "@/services/job-service";
import * as matchingService from "@/services/matching-service";
import { JobResponse } from "@/types/job";
import { MatchingConfigResponse, MatchResultResponse } from "@/types/matching";
import { ApiRequestError } from "@/services/api";
import { createMockSession } from "@/test/test-utils";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/hr/jobs/101/matches",
}));

describe("app/hr/jobs/[jobId]/matches/page.tsx", () => {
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

  const mockConfig: MatchingConfigResponse = {
    version: 1,
    skillsWeight: 50,
    experienceWeight: 30,
    educationWeight: 20,
    strongThreshold: 80,
    potentialThreshold: 60,
  };

  const mockMatches: MatchResultResponse[] = [
    {
      rank: 1,
      applicationId: 501,
      candidateId: 10,
      candidateFullName: "Nguyễn Văn A",
      overallScore: 92,
      skillsScore: 95,
      experienceScore: 90,
      educationScore: 85,
      matchCategory: "STRONG_MATCH",
      matchedSkills: ["Java", "Spring Boot", "PostgreSQL"],
      missingSkills: ["Docker"],
      explanation: {
        semanticSimilarityScore: 0.94,
        scoringVersion: "v1.2",
        reviewedResumeRequired: true,
      },
      calculatedAt: "2026-09-07T08:00:00Z",
    },
    {
      rank: 2,
      applicationId: 502,
      candidateId: 11,
      candidateFullName: "Trần Thị B",
      overallScore: 78,
      skillsScore: 80,
      experienceScore: 75,
      educationScore: 80,
      matchCategory: "POTENTIAL_MATCH",
      matchedSkills: ["Java"],
      missingSkills: ["Spring Boot"],
      explanation: {
        semanticSimilarityScore: 0.82,
      },
      calculatedAt: "2026-09-07T08:00:00Z",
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

  afterEach(() => {
    vi.clearAllTimers();
  });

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

    render(<HrMatchesPage params={Promise.resolve({ jobId: "101" })} />);

    expect(screen.getByText("Không có quyền truy cập")).toBeInTheDocument();
    expect(screen.queryByText("Kết quả khớp ứng viên")).not.toBeInTheDocument();
  });

  it.each(["invalid-id", "0", "-1", "9007199254740992"])(
    "hiển thị 404 khi jobId không hợp lệ (%s)",
    async (invalidJobId) => {
      render(<HrMatchesPage params={Promise.resolve({ jobId: invalidJobId })} />);

      expect(await screen.findByText("Không tìm thấy tin tuyển dụng")).toBeInTheDocument();
    },
  );

  it("hiển thị 404 khi job không tồn tại", async () => {
    vi.spyOn(jobService, "getHrJobById").mockRejectedValue(new ApiRequestError("NOT_FOUND", "Job not found", 404));
    vi.spyOn(matchingService, "getMatchingConfig").mockResolvedValue(mockConfig);
    vi.spyOn(matchingService, "getJobMatches").mockResolvedValue({
      data: [],
      page: 1,
      pageSize: 10,
      total: 0,
    });

    render(<HrMatchesPage params={Promise.resolve({ jobId: "999" })} />);

    expect(await screen.findByText("Không tìm thấy tin tuyển dụng")).toBeInTheDocument();
  });

  it("hiển thị 403 khi HR không sở hữu tin tuyển dụng này", async () => {
    vi.spyOn(jobService, "getHrJobById").mockRejectedValue(new ApiRequestError("FORBIDDEN", "Forbidden", 403));
    vi.spyOn(matchingService, "getMatchingConfig").mockResolvedValue(mockConfig);
    vi.spyOn(matchingService, "getJobMatches").mockResolvedValue({
      data: [],
      page: 1,
      pageSize: 10,
      total: 0,
    });

    render(<HrMatchesPage params={Promise.resolve({ jobId: "101" })} />);

    expect(await screen.findByText("Không có quyền truy cập")).toBeInTheDocument();
  });

  it("tải và hiển thị đầy đủ tiêu đề job, thanh trọng số cấu hình và bảng xếp hạng", async () => {
    vi.spyOn(jobService, "getHrJobById").mockResolvedValue(mockJob);
    vi.spyOn(matchingService, "getMatchingConfig").mockResolvedValue(mockConfig);
    vi.spyOn(matchingService, "getJobMatches").mockResolvedValue({
      data: mockMatches,
      page: 1,
      pageSize: 10,
      total: 2,
    });

    render(<HrMatchesPage params={Promise.resolve({ jobId: "101" })} />);

    // Header with job title
    expect(await screen.findByText("Kết quả khớp ứng viên — Senior Java Backend Engineer")).toBeInTheDocument();

    // Config bar
    expect(screen.getByText("50%")).toBeInTheDocument(); // Kỹ năng
    expect(screen.getByText("30%")).toBeInTheDocument(); // Kinh nghiệm
    expect(screen.getByText("20%")).toBeInTheDocument(); // Học vấn
    expect(screen.getByText("≥ 80%")).toBeInTheDocument(); // Ngưỡng mạnh
    expect(screen.getByText("≥ 60%")).toBeInTheDocument(); // Ngưỡng tiềm năng

    // Table data
    expect(screen.getByText("Nguyễn Văn A")).toBeInTheDocument();
    expect(screen.getByText("Trần Thị B")).toBeInTheDocument();
    expect(screen.getByText("92%")).toBeInTheDocument();
    expect(screen.getByText("Khớp mạnh")).toBeInTheDocument();
    expect(screen.getByText("78%")).toBeInTheDocument();
    expect(screen.getByText("Tiềm năng")).toBeInTheDocument();
  });

  it("hiển thị EmptyState khi chưa có kết quả matching nào", async () => {
    vi.spyOn(jobService, "getHrJobById").mockResolvedValue(mockJob);
    vi.spyOn(matchingService, "getMatchingConfig").mockResolvedValue(mockConfig);
    vi.spyOn(matchingService, "getJobMatches").mockResolvedValue({
      data: [],
      page: 1,
      pageSize: 10,
      total: 0,
    });

    render(<HrMatchesPage params={Promise.resolve({ jobId: "101" })} />);

    expect(await screen.findByText("Chưa có kết quả xếp hạng nào")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tính lại điểm khớp ngay" })).toBeInTheDocument();
  });

  it("luồng tính lại điểm khớp bất đồng bộ: POST 202 -> Polling QUEUED -> SUCCEEDED -> Refresh", async () => {
    vi.useFakeTimers();

    vi.spyOn(jobService, "getHrJobById").mockResolvedValue(mockJob);
    vi.spyOn(matchingService, "getMatchingConfig").mockResolvedValue(mockConfig);
    const getMatchesSpy = vi.spyOn(matchingService, "getJobMatches").mockResolvedValue({
      data: mockMatches,
      page: 1,
      pageSize: 10,
      total: 2,
    });

    const triggerSpy = vi.spyOn(matchingService, "triggerRecalculateMatches").mockResolvedValue({
      id: 77,
      jobId: 101,
      status: "PROCESSING",
      eligibleApplicationCount: 2,
      recalculatedCount: 0,
      startedAt: "2026-09-07T08:00:00Z",
      completedAt: null,
      errorCode: null,
    });

    const pollSpy = vi
      .spyOn(matchingService, "getRecalculationJobStatus")
      .mockResolvedValueOnce({
        id: 77,
        jobId: 101,
        status: "PROCESSING",
        eligibleApplicationCount: 2,
        recalculatedCount: 1,
        startedAt: "2026-09-07T08:00:00Z",
        completedAt: null,
        errorCode: null,
      })
      .mockResolvedValueOnce({
        id: 77,
        jobId: 101,
        status: "SUCCEEDED",
        eligibleApplicationCount: 2,
        recalculatedCount: 2,
        startedAt: "2026-09-07T08:00:00Z",
        completedAt: "2026-09-07T08:00:05Z",
        errorCode: null,
      });

    render(<HrMatchesPage params={Promise.resolve({ jobId: "101" })} />);

    // Chờ tải xong ban đầu
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });

    const recalcBtn = screen.getByRole("button", { name: "Tính lại điểm khớp" });
    await act(async () => {
      fireEvent.click(recalcBtn);
    });

    expect(triggerSpy).toHaveBeenCalledWith(101, expect.any(AbortSignal));

    // Tiến tới lần poll đầu tiên
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(pollSpy).toHaveBeenCalledWith(101, 77, expect.any(AbortSignal));

    // Tiến tới lần poll thứ hai (SUCCEEDED)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(screen.getByText("Tính lại điểm khớp thành công! Đã xử lý 2 hồ sơ ứng tuyển.")).toBeInTheDocument();
    expect(getMatchesSpy).toHaveBeenCalledTimes(2);

    vi.useRealTimers();
  });

  it("kiểm tra an toàn response.jobId trong khi polling", async () => {
    vi.useFakeTimers();

    vi.spyOn(jobService, "getHrJobById").mockResolvedValue(mockJob);
    vi.spyOn(matchingService, "getMatchingConfig").mockResolvedValue(mockConfig);
    vi.spyOn(matchingService, "getJobMatches").mockResolvedValue({
      data: mockMatches,
      page: 1,
      pageSize: 10,
      total: 2,
    });

    vi.spyOn(matchingService, "triggerRecalculateMatches").mockResolvedValue({
      id: 77,
      jobId: 101,
      status: "PROCESSING",
      eligibleApplicationCount: 2,
      recalculatedCount: 0,
      startedAt: "2026-09-07T08:00:00Z",
      completedAt: null,
      errorCode: null,
    });

    // Mismatched jobId in response
    vi.spyOn(matchingService, "getRecalculationJobStatus").mockResolvedValue({
      id: 77,
      jobId: 999, // Mismatched!
      status: "PROCESSING",
      eligibleApplicationCount: 2,
      recalculatedCount: 0,
      startedAt: "2026-09-07T08:00:00Z",
      completedAt: null,
      errorCode: null,
    });

    render(<HrMatchesPage params={Promise.resolve({ jobId: "101" })} />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });

    const recalcBtn = screen.getByRole("button", { name: "Tính lại điểm khớp" });
    await act(async () => {
      fireEvent.click(recalcBtn);
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(screen.getByText("Mã định danh công việc không khớp với tiến trình tính lại điểm.")).toBeInTheDocument();

    vi.useRealTimers();
  });

  it("xử lý 409 Conflict khi kích hoạt tính lại điểm khớp", async () => {
    vi.spyOn(jobService, "getHrJobById").mockResolvedValue(mockJob);
    vi.spyOn(matchingService, "getMatchingConfig").mockResolvedValue(mockConfig);
    vi.spyOn(matchingService, "getJobMatches").mockResolvedValue({
      data: mockMatches,
      page: 1,
      pageSize: 10,
      total: 2,
    });

    vi.spyOn(matchingService, "triggerRecalculateMatches").mockRejectedValue(
      new ApiRequestError("CONFLICT", "Recalculation already running", 409),
    );

    render(<HrMatchesPage params={Promise.resolve({ jobId: "101" })} />);

    expect(await screen.findByText("Kết quả khớp ứng viên — Senior Java Backend Engineer")).toBeInTheDocument();

    const recalcBtn = screen.getByRole("button", { name: "Tính lại điểm khớp" });
    fireEvent.click(recalcBtn);

    await waitFor(() => {
      expect(screen.getByText("Đang có một tiến trình tính lại điểm khớp chạy trong nền")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Làm mới danh sách" })).toBeInTheDocument();
    });
  });

  it("mở và cập nhật Matching Config Modal thành công", async () => {
    vi.spyOn(jobService, "getHrJobById").mockResolvedValue(mockJob);
    vi.spyOn(matchingService, "getMatchingConfig").mockResolvedValue(mockConfig);
    vi.spyOn(matchingService, "getJobMatches").mockResolvedValue({
      data: mockMatches,
      page: 1,
      pageSize: 10,
      total: 2,
    });

    vi.spyOn(matchingService, "updateMatchingConfig").mockResolvedValue({
      ...mockConfig,
      skillsWeight: 60,
      experienceWeight: 20,
      educationWeight: 20,
      version: 2,
    });

    render(<HrMatchesPage params={Promise.resolve({ jobId: "101" })} />);

    expect(await screen.findByText("Kết quả khớp ứng viên — Senior Java Backend Engineer")).toBeInTheDocument();

    // Click Cấu hình trọng số
    const configBtn = screen.getByRole("button", { name: "Cấu hình trọng số" });
    fireEvent.click(configBtn);

    expect(screen.getByRole("heading", { name: "Cấu hình trọng số Matching" })).toBeInTheDocument();

    // Sửa trọng số: 60 + 20 + 20 = 100
    fireEvent.change(screen.getByLabelText("Kỹ năng (%)"), { target: { value: "60" } });
    fireEvent.change(screen.getByLabelText("Kinh nghiệm (%)"), { target: { value: "20" } });

    fireEvent.click(screen.getByRole("button", { name: "Lưu cấu hình" }));

    await waitFor(() => {
      expect(screen.getByText("Đã cập nhật cấu hình trọng số thành công.")).toBeInTheDocument();
    });
  });

  it("mở Matching Explanation Modal khi bấm Chi tiết điểm", async () => {
    vi.spyOn(jobService, "getHrJobById").mockResolvedValue(mockJob);
    vi.spyOn(matchingService, "getMatchingConfig").mockResolvedValue(mockConfig);
    vi.spyOn(matchingService, "getJobMatches").mockResolvedValue({
      data: mockMatches,
      page: 1,
      pageSize: 10,
      total: 2,
    });

    render(<HrMatchesPage params={Promise.resolve({ jobId: "101" })} />);

    expect(await screen.findByText("Kết quả khớp ứng viên — Senior Java Backend Engineer")).toBeInTheDocument();

    const detailButtons = screen.getAllByRole("button", { name: /Chi tiết điểm/i });
    fireEvent.click(detailButtons[0]);

    expect(screen.getByRole("heading", { name: "Giải thích điểm khớp hồ sơ" })).toBeInTheDocument();
    expect(screen.getByText(/Nguyễn Văn A · Đơn ứng tuyển #501/)).toBeInTheDocument();
    expect(screen.getByText("Java")).toBeInTheDocument();
  });

  it("xử lý trạng thái FAILED trong polling và hiển thị mã lỗi", async () => {
    vi.useFakeTimers();

    vi.spyOn(jobService, "getHrJobById").mockResolvedValue(mockJob);
    vi.spyOn(matchingService, "getMatchingConfig").mockResolvedValue(mockConfig);
    vi.spyOn(matchingService, "getJobMatches").mockResolvedValue({
      data: mockMatches,
      page: 1,
      pageSize: 10,
      total: 2,
    });

    vi.spyOn(matchingService, "triggerRecalculateMatches").mockResolvedValue({
      id: 77,
      jobId: 101,
      status: "PROCESSING",
      eligibleApplicationCount: 2,
      recalculatedCount: 0,
      startedAt: "2026-09-07T08:00:00Z",
      completedAt: null,
      errorCode: null,
    });

    vi.spyOn(matchingService, "getRecalculationJobStatus").mockResolvedValue({
      id: 77,
      jobId: 101,
      status: "FAILED",
      eligibleApplicationCount: 2,
      recalculatedCount: 0,
      startedAt: "2026-09-07T08:00:00Z",
      completedAt: "2026-09-07T08:00:05Z",
      errorCode: "EMBEDDING_PROVIDER_ERROR",
    });

    render(<HrMatchesPage params={Promise.resolve({ jobId: "101" })} />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });

    const recalcBtn = screen.getByRole("button", { name: "Tính lại điểm khớp" });
    await act(async () => {
      fireEvent.click(recalcBtn);
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(
      screen.getByText("Quá trình tính điểm thất bại (Mã lỗi: EMBEDDING_PROVIDER_ERROR). Vui lòng thử lại."),
    ).toBeInTheDocument();

    vi.useRealTimers();
  });

  it("tự động thử lại khi gặp lỗi polling tạm thời và phục hồi thành công", async () => {
    vi.useFakeTimers();

    vi.spyOn(jobService, "getHrJobById").mockResolvedValue(mockJob);
    vi.spyOn(matchingService, "getMatchingConfig").mockResolvedValue(mockConfig);
    vi.spyOn(matchingService, "getJobMatches").mockResolvedValue({
      data: mockMatches,
      page: 1,
      pageSize: 10,
      total: 2,
    });

    vi.spyOn(matchingService, "triggerRecalculateMatches").mockResolvedValue({
      id: 77,
      jobId: 101,
      status: "PROCESSING",
      eligibleApplicationCount: 2,
      recalculatedCount: 0,
      startedAt: "2026-09-07T08:00:00Z",
      completedAt: null,
      errorCode: null,
    });

    const pollSpy = vi
      .spyOn(matchingService, "getRecalculationJobStatus")
      // Lần 1: lỗi mạng tạm thời
      .mockRejectedValueOnce(new ApiRequestError("SERVER_ERROR", "Lỗi tạm thời", 500))
      // Lần 2: thành công SUCCEEDED
      .mockResolvedValueOnce({
        id: 77,
        jobId: 101,
        status: "SUCCEEDED",
        eligibleApplicationCount: 2,
        recalculatedCount: 2,
        startedAt: "2026-09-07T08:00:00Z",
        completedAt: "2026-09-07T08:00:05Z",
        errorCode: null,
      });

    render(<HrMatchesPage params={Promise.resolve({ jobId: "101" })} />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });

    const recalcBtn = screen.getByRole("button", { name: "Tính lại điểm khớp" });
    await act(async () => {
      fireEvent.click(recalcBtn);
    });

    // Sau lần 1 lỗi tạm thời, không dừng ngay mà thử lại
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    // Sau lần 2 phục hồi SUCCEEDED
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(pollSpy).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Tính lại điểm khớp thành công! Đã xử lý 2 hồ sơ ứng tuyển.")).toBeInTheDocument();

    vi.useRealTimers();
  });

  it("dừng polling và hiển thị thông báo lỗi sau khi lỗi lặp lại quá 3 lần", async () => {
    vi.useFakeTimers();

    vi.spyOn(jobService, "getHrJobById").mockResolvedValue(mockJob);
    vi.spyOn(matchingService, "getMatchingConfig").mockResolvedValue(mockConfig);
    vi.spyOn(matchingService, "getJobMatches").mockResolvedValue({
      data: mockMatches,
      page: 1,
      pageSize: 10,
      total: 2,
    });

    vi.spyOn(matchingService, "triggerRecalculateMatches").mockResolvedValue({
      id: 77,
      jobId: 101,
      status: "PROCESSING",
      eligibleApplicationCount: 2,
      recalculatedCount: 0,
      startedAt: "2026-09-07T08:00:00Z",
      completedAt: null,
      errorCode: null,
    });

    vi.spyOn(matchingService, "getRecalculationJobStatus").mockRejectedValue(
      new ApiRequestError("SERVER_ERROR", "Mất kết nối máy chủ liên tục", 500),
    );

    render(<HrMatchesPage params={Promise.resolve({ jobId: "101" })} />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });

    const recalcBtn = screen.getByRole("button", { name: "Tính lại điểm khớp" });
    await act(async () => {
      fireEvent.click(recalcBtn);
    });

    // Lần 1
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    // Lần 2
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    // Lần 3 (ngưỡng max)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(screen.getByText("Mất kết nối máy chủ liên tục")).toBeInTheDocument();

    vi.useRealTimers();
  });

  it("hủy polling và abort request khi component unmount", async () => {
    vi.useFakeTimers();

    vi.spyOn(jobService, "getHrJobById").mockResolvedValue(mockJob);
    vi.spyOn(matchingService, "getMatchingConfig").mockResolvedValue(mockConfig);
    vi.spyOn(matchingService, "getJobMatches").mockResolvedValue({
      data: mockMatches,
      page: 1,
      pageSize: 10,
      total: 2,
    });

    vi.spyOn(matchingService, "triggerRecalculateMatches").mockResolvedValue({
      id: 77,
      jobId: 101,
      status: "PROCESSING",
      eligibleApplicationCount: 2,
      recalculatedCount: 0,
      startedAt: "2026-09-07T08:00:00Z",
      completedAt: null,
      errorCode: null,
    });

    const pollSpy = vi.spyOn(matchingService, "getRecalculationJobStatus");

    const { unmount } = render(<HrMatchesPage params={Promise.resolve({ jobId: "101" })} />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });

    const recalcBtn = screen.getByRole("button", { name: "Tính lại điểm khớp" });
    await act(async () => {
      fireEvent.click(recalcBtn);
    });

    // Unmount khi đang trong quá trình polling
    unmount();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });

    // Sau khi unmount, không còn request polling mới nào được kích hoạt
    expect(pollSpy).not.toHaveBeenCalled();

    vi.useRealTimers();
  });
});
