import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import CandidateResumesPage from "../page";
import * as authContext from "@/context/auth-context";
import * as resumeService from "@/services/resume-service";
import { ResumeResponse } from "@/types/resume";
import { PageResponse } from "@/types/api";
import { ApiRequestError } from "@/services/api";
import { createMockSession } from "@/test/test-utils";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
  usePathname: () => "/candidate/resumes",
}));

describe("app/candidate/resumes/page.tsx", () => {
  const mockResumeList: ResumeResponse[] = [
    {
      id: 1,
      candidateId: 10,
      filePath: "/storage/cv1.pdf",
      fileName: "CV_NguyenVanA.pdf",
      fileType: "application/pdf",
      fileSize: 102400,
      parsingStatus: "SUCCESS",
      createdAt: "2026-09-07T08:00:00Z",
      updatedAt: "2026-09-07T08:05:00Z",
    },
  ];

  const mockPageResponse: PageResponse<ResumeResponse> = {
    data: mockResumeList,
    page: 1,
    pageSize: 10,
    total: 1,
  };

  beforeEach(() => {
    vi.restoreAllMocks();

    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ userId: 10, role: "CANDIDATE", accessToken: "dummy-token" }),
      role: "CANDIDATE",
      token: "dummy-token",
      userId: 10,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("hiển thị trạng thái empty khi danh sách data rỗng", async () => {
    vi.spyOn(resumeService, "getResumes").mockResolvedValue({
      data: [],
      page: 1,
      pageSize: 10,
      total: 0,
    });

    render(<CandidateResumesPage />);

    expect(screen.getByText("Đang tải danh sách hồ sơ CV...")).toBeInTheDocument();

    expect(await screen.findByText("Chưa có bản CV nào")).toBeInTheDocument();
    expect(screen.getByText("Tải lên CV mới")).toBeInTheDocument();
  });

  it("hiển thị danh sách CV khi đã có dữ liệu từ PageResponse", async () => {
    vi.spyOn(resumeService, "getResumes").mockResolvedValue(mockPageResponse);

    render(<CandidateResumesPage />);

    expect(await screen.findByText("CV_NguyenVanA.pdf")).toBeInTheDocument();
    expect(screen.getByText("Đã trích xuất")).toBeInTheDocument();
    expect(screen.getByText("100.0 KB")).toBeInTheDocument();
  });

  it("hiển thị trạng thái lỗi khi fetch ban đầu thất bại và hỗ trợ thử lại", async () => {
    vi.spyOn(resumeService, "getResumes")
      .mockRejectedValueOnce(new ApiRequestError("INTERNAL_ERROR", "Máy chủ bận", 500))
      .mockResolvedValueOnce(mockPageResponse);

    render(<CandidateResumesPage />);

    expect(await screen.findByText("Không thể tải danh sách CV")).toBeInTheDocument();
    expect(screen.getByText("Máy chủ bận")).toBeInTheDocument();

    const retryBtn = screen.getByRole("button", { name: /Thử lại/i });
    fireEvent.click(retryBtn);

    expect(await screen.findByText("CV_NguyenVanA.pdf")).toBeInTheDocument();
  });

  it("thực hiện polling khi có CV trạng thái PENDING hoặc PROCESSING", async () => {
    vi.useFakeTimers();

    const pendingResume: ResumeResponse = {
      id: 2,
      candidateId: 10,
      filePath: "/storage/cv2.pdf",
      fileName: "CV_Pending.pdf",
      fileType: "application/pdf",
      fileSize: 204800,
      parsingStatus: "PROCESSING",
      createdAt: "2026-09-07T08:00:00Z",
      updatedAt: "2026-09-07T08:00:00Z",
    };

    const completedResume: ResumeResponse = {
      ...pendingResume,
      parsingStatus: "SUCCESS",
    };

    const getResumesSpy = vi
      .spyOn(resumeService, "getResumes")
      .mockResolvedValueOnce({ data: [pendingResume], page: 1, pageSize: 10, total: 1 })
      .mockResolvedValueOnce({ data: [completedResume], page: 1, pageSize: 10, total: 1 });

    render(<CandidateResumesPage />);

    // Fast-forward initial fetch
    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByText("CV_Pending.pdf")).toBeInTheDocument();
    expect(screen.getByText("Đang trích xuất")).toBeInTheDocument();

    // Advance 3500ms for polling timer
    await act(async () => {
      vi.advanceTimersByTime(3500);
      await Promise.resolve();
    });

    expect(getResumesSpy).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Đã trích xuất")).toBeInTheDocument();
  });

  it("dừng polling và không gọi tiếp sau 3 lần lỗi liên tiếp", async () => {
    vi.useFakeTimers();

    const processingResume: ResumeResponse = {
      id: 3,
      candidateId: 10,
      filePath: "/storage/cv3.pdf",
      fileName: "CV_Processing.pdf",
      fileType: "application/pdf",
      fileSize: 150000,
      parsingStatus: "PROCESSING",
      createdAt: "2026-09-07T08:00:00Z",
      updatedAt: "2026-09-07T08:00:00Z",
    };

    const getResumesSpy = vi
      .spyOn(resumeService, "getResumes")
      .mockResolvedValueOnce({ data: [processingResume], page: 1, pageSize: 10, total: 1 })
      .mockRejectedValueOnce(new Error("Network Error 1"))
      .mockRejectedValueOnce(new Error("Network Error 2"))
      .mockRejectedValueOnce(new Error("Network Error 3"));

    render(<CandidateResumesPage />);

    await act(async () => {
      await Promise.resolve();
    });

    // 1st polling fail
    await act(async () => {
      vi.advanceTimersByTime(3500);
      await Promise.resolve();
    });

    // 2nd polling fail
    await act(async () => {
      vi.advanceTimersByTime(3500);
      await Promise.resolve();
    });

    // 3rd polling fail
    await act(async () => {
      vi.advanceTimersByTime(3500);
      await Promise.resolve();
    });

    expect(getResumesSpy).toHaveBeenCalledTimes(4); // 1 initial + 3 polls
    expect(screen.getByText(/Không thể cập nhật trạng thái tự động do sự cố mạng/i)).toBeInTheDocument();

    // Advance further time: ensure no 5th call is made
    await act(async () => {
      vi.advanceTimersByTime(7000);
      await Promise.resolve();
    });

    expect(getResumesSpy).toHaveBeenCalledTimes(4);
  });

  it("hủy polling và abort request khi component unmount", async () => {
    vi.useFakeTimers();

    const processingResume: ResumeResponse = {
      id: 4,
      candidateId: 10,
      filePath: "/storage/cv4.pdf",
      fileName: "CV_Unmount.pdf",
      fileType: "application/pdf",
      fileSize: 150000,
      parsingStatus: "PROCESSING",
      createdAt: "2026-09-07T08:00:00Z",
      updatedAt: "2026-09-07T08:00:00Z",
    };

    const getResumesSpy = vi.spyOn(resumeService, "getResumes").mockResolvedValue({
      data: [processingResume],
      page: 1,
      pageSize: 10,
      total: 1,
    });

    const { unmount } = render(<CandidateResumesPage />);

    await act(async () => {
      await Promise.resolve();
    });

    expect(getResumesSpy).toHaveBeenCalledTimes(1);

    // Unmount before next poll fires
    unmount();

    // Advance time after unmount
    await act(async () => {
      vi.advanceTimersByTime(5000);
      await Promise.resolve();
    });

    // Polling must not trigger after unmount
    expect(getResumesSpy).toHaveBeenCalledTimes(1);
  });

  it("cho phép xóa CV với xác nhận inline", async () => {
    vi.spyOn(resumeService, "getResumes").mockResolvedValue(mockPageResponse);
    vi.spyOn(resumeService, "deleteResume").mockResolvedValue(undefined);

    render(<CandidateResumesPage />);

    expect(await screen.findByText("CV_NguyenVanA.pdf")).toBeInTheDocument();

    const deleteBtn = screen.getByLabelText(/Xóa tệp CV_NguyenVanA.pdf/i);
    fireEvent.click(deleteBtn);

    expect(screen.getByText("Xác nhận xóa?")).toBeInTheDocument();

    const confirmBtn = screen.getByRole("button", { name: "Xóa" });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(resumeService.deleteResume).toHaveBeenCalledWith(1);
      expect(screen.queryByText("CV_NguyenVanA.pdf")).not.toBeInTheDocument();
    });
  });

  it("giữ nguyên dòng CV và hiển thị lỗi khi thao tác xóa thất bại", async () => {
    vi.spyOn(resumeService, "getResumes").mockResolvedValue(mockPageResponse);
    vi.spyOn(resumeService, "deleteResume").mockRejectedValue(
      new ApiRequestError("FORBIDDEN", "Bạn không có quyền xóa CV này", 403),
    );

    render(<CandidateResumesPage />);

    expect(await screen.findByText("CV_NguyenVanA.pdf")).toBeInTheDocument();

    const deleteBtn = screen.getByLabelText(/Xóa tệp CV_NguyenVanA.pdf/i);
    fireEvent.click(deleteBtn);

    const confirmBtn = screen.getByRole("button", { name: "Xóa" });
    fireEvent.click(confirmBtn);

    expect(await screen.findByText("Bạn không có quyền xóa CV này")).toBeInTheDocument();
    // CV row still exists
    expect(screen.getByText("CV_NguyenVanA.pdf")).toBeInTheDocument();
  });

  it("retry thành công cập nhật state sang PENDING và kích hoạt polling trả về SUCCESS", async () => {
    vi.useFakeTimers();

    const failedResume: ResumeResponse = {
      id: 12,
      candidateId: 10,
      filePath: "/storage/cv12.pdf",
      fileName: "CV_Failed.pdf",
      fileType: "application/pdf",
      fileSize: 102400,
      parsingStatus: "FAILED",
      createdAt: "2026-09-07T08:00:00Z",
      updatedAt: "2026-09-07T08:05:00Z",
    };

    const pendingResume: ResumeResponse = {
      ...failedResume,
      parsingStatus: "PENDING",
    };

    const successResume: ResumeResponse = {
      ...failedResume,
      parsingStatus: "SUCCESS",
    };

    // Chuỗi test theo yêu cầu:
    // 1. Initial fetch trả CV FAILED (không kích hoạt polling)
    const getResumesSpy = vi
      .spyOn(resumeService, "getResumes")
      .mockResolvedValueOnce({ data: [failedResume], page: 1, pageSize: 10, total: 1 })
      // 3. Lần polling tiếp theo sau retry trả CV SUCCESS
      .mockResolvedValueOnce({ data: [successResume], page: 1, pageSize: 10, total: 1 });

    // 2. Retry trả CV PENDING
    const retrySpy = vi.spyOn(resumeService, "retryResumeParsing").mockResolvedValue(pendingResume);

    render(<CandidateResumesPage />);

    // Flush initial load
    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByText("CV_Failed.pdf")).toBeInTheDocument();
    expect(screen.getByText("Trích xuất thất bại")).toBeInTheDocument();

    // Bấm thử lại trích xuất
    const retryBtn = screen.getByLabelText("Thử lại trích xuất tệp CV_Failed.pdf");
    await act(async () => {
      fireEvent.click(retryBtn);
    });

    expect(retrySpy).toHaveBeenCalledWith(12);

    // Cập nhật state sang PENDING ngay sau khi API retry resolve
    expect(screen.getByText("Đang chờ xử lý")).toBeInTheDocument();

    // Advance 3500ms để polling timer kích hoạt
    await act(async () => {
      vi.advanceTimersByTime(3500);
      await Promise.resolve();
    });

    // Polling hoàn tất và đưa CV sang trạng thái SUCCESS
    expect(getResumesSpy).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Đã trích xuất")).toBeInTheDocument();
  });

  it("giữ nguyên hàng CV FAILED và hiển thị banner lỗi khi retry thất bại", async () => {
    const failedResume: ResumeResponse = {
      id: 12,
      candidateId: 10,
      filePath: "/storage/cv12.pdf",
      fileName: "CV_Failed.pdf",
      fileType: "application/pdf",
      fileSize: 102400,
      parsingStatus: "FAILED",
      createdAt: "2026-09-07T08:00:00Z",
      updatedAt: "2026-09-07T08:05:00Z",
    };

    vi.spyOn(resumeService, "getResumes").mockResolvedValue({
      data: [failedResume],
      page: 1,
      pageSize: 10,
      total: 1,
    });

    vi.spyOn(resumeService, "retryResumeParsing").mockRejectedValue(
      new ApiRequestError("BAD_REQUEST", "Đã vượt quá số lần thử lại tối đa cho phép", 400),
    );

    render(<CandidateResumesPage />);

    expect(await screen.findByText("CV_Failed.pdf")).toBeInTheDocument();
    expect(screen.getByText("Trích xuất thất bại")).toBeInTheDocument();

    const retryBtn = screen.getByLabelText("Thử lại trích xuất tệp CV_Failed.pdf");
    fireEvent.click(retryBtn);

    expect(await screen.findByText("Đã vượt quá số lần thử lại tối đa cho phép")).toBeInTheDocument();
    // Hàng CV vẫn giữ nguyên FAILED
    expect(screen.getByText("CV_Failed.pdf")).toBeInTheDocument();
    expect(screen.getByText("Trích xuất thất bại")).toBeInTheDocument();
  });
});
