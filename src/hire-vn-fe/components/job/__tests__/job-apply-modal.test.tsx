import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { JobApplyModal } from "../job-apply-modal";
import * as resumeService from "@/services/resume-service";
import * as applicationService from "@/services/application-service";
import { JobResponse } from "@/types/job";
import { ResumeResponse } from "@/types/resume";
import { ApiRequestError } from "@/services/api";

describe("components/job/job-apply-modal.tsx", () => {
  const mockJob: JobResponse = {
    id: 101,
    hrId: 5,
    title: "Kỹ sư Cầu nối Frontend",
    description: "Mô tả",
    requirements: "Yêu cầu",
    benefits: "Quyền lợi",
    location: "Đà Nẵng",
    deadline: "2026-12-31",
    jobStatus: "OPEN",
    version: 1,
    createdAt: "2026-09-01T08:00:00Z",
    updatedAt: "2026-09-01T08:00:00Z",
  };

  const mockResumes: ResumeResponse[] = [
    {
      id: 201,
      candidateId: 10,
      filePath: "/storage/cv1.pdf",
      fileName: "CV_Frontend_NguyenVanA.pdf",
      fileType: "application/pdf",
      fileSize: 102400,
      parsingStatus: "SUCCESS",
      createdAt: "2026-09-07T08:00:00Z",
      updatedAt: "2026-09-07T08:05:00Z",
    },
    {
      id: 202,
      candidateId: 10,
      filePath: "/storage/cv2.pdf",
      fileName: "CV_Fullstack.pdf",
      fileType: "application/pdf",
      fileSize: 204800,
      parsingStatus: "PENDING",
      createdAt: "2026-09-07T08:00:00Z",
      updatedAt: "2026-09-07T08:00:00Z",
    },
  ];

  const mockOnClose = vi.fn();
  const mockOnApplySuccess = vi.fn();

  beforeEach(() => {
    vi.restoreAllMocks();
    mockOnClose.mockReset();
    mockOnApplySuccess.mockReset();
  });

  it("không render gì khi isOpen = false", () => {
    const { container } = render(
      <JobApplyModal job={mockJob} isOpen={false} onClose={mockOnClose} onApplySuccess={mockOnApplySuccess} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("hiển thị danh sách CV khi mở modal và cho phép chọn nộp CV", async () => {
    vi.spyOn(resumeService, "getResumes").mockResolvedValue({
      data: mockResumes,
      page: 1,
      pageSize: 10,
      total: 2,
    });

    vi.spyOn(applicationService, "applyCandidateJob").mockResolvedValue({
      id: 501,
      job: {
        id: 101,
        title: "Kỹ sư Cầu nối Frontend",
      },
      candidate: {
        id: 10,
        fullName: "Nguyễn Văn A",
        email: "candidate@example.com",
        location: "Đà Nẵng",
      },
      resume: {
        id: 201,
        fileName: "CV_Frontend_NguyenVanA.pdf",
        parsingStatus: "SUCCESS",
      },
      status: "PENDING",
      createdAt: "2026-09-07T08:00:00Z",
      updatedAt: "2026-09-07T08:00:00Z",
    });

    render(<JobApplyModal job={mockJob} isOpen={true} onClose={mockOnClose} onApplySuccess={mockOnApplySuccess} />);

    expect(await screen.findByText("CV_Frontend_NguyenVanA.pdf")).toBeInTheDocument();
    expect(screen.getByText("CV_Fullstack.pdf")).toBeInTheDocument();

    const submitBtn = screen.getByRole("button", { name: /Xác nhận nộp đơn/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(applicationService.applyCandidateJob).toHaveBeenCalledWith(101, { resumeId: 201 });
      expect(mockOnApplySuccess).toHaveBeenCalledTimes(1);
      expect(screen.getByText("Nộp hồ sơ thành công!")).toBeInTheDocument();
    });
  });

  it("hiển thị hướng dẫn khi ứng viên chưa có bản CV nào", async () => {
    vi.spyOn(resumeService, "getResumes").mockResolvedValue({
      data: [],
      page: 1,
      pageSize: 10,
      total: 0,
    });

    render(<JobApplyModal job={mockJob} isOpen={true} onClose={mockOnClose} onApplySuccess={mockOnApplySuccess} />);

    expect(await screen.findByText("Bạn chưa có hồ sơ CV nào")).toBeInTheDocument();
    expect(screen.getByText("Tải CV lên ngay")).toBeInTheDocument();
  });

  it("xử lý lỗi khi nộp trùng đơn (409 Conflict)", async () => {
    vi.spyOn(resumeService, "getResumes").mockResolvedValue({
      data: mockResumes,
      page: 1,
      pageSize: 10,
      total: 2,
    });

    vi.spyOn(applicationService, "applyCandidateJob").mockRejectedValue(
      new ApiRequestError("DUPLICATE_APPLICATION", "Already applied", 409),
    );

    render(<JobApplyModal job={mockJob} isOpen={true} onClose={mockOnClose} onApplySuccess={mockOnApplySuccess} />);

    expect(await screen.findByText("CV_Frontend_NguyenVanA.pdf")).toBeInTheDocument();

    const submitBtn = screen.getByRole("button", { name: /Xác nhận nộp đơn/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByText("Bạn đã nộp đơn ứng tuyển cho vị trí này trước đó.")).toBeInTheDocument();
    expect(mockOnApplySuccess).not.toHaveBeenCalled();
  });

  it("xử lý lỗi khi job đã đóng (400 Bad Request)", async () => {
    vi.spyOn(resumeService, "getResumes").mockResolvedValue({
      data: mockResumes,
      page: 1,
      pageSize: 10,
      total: 2,
    });

    vi.spyOn(applicationService, "applyCandidateJob").mockRejectedValue(
      new ApiRequestError("JOB_NOT_OPEN", "Job closed", 400),
    );

    render(<JobApplyModal job={mockJob} isOpen={true} onClose={mockOnClose} onApplySuccess={mockOnApplySuccess} />);

    expect(await screen.findByText("CV_Frontend_NguyenVanA.pdf")).toBeInTheDocument();

    const submitBtn = screen.getByRole("button", { name: /Xác nhận nộp đơn/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByText("Vị trí tuyển dụng đã đóng hoặc không còn nhận hồ sơ.")).toBeInTheDocument();
  });

  it("xử lý lỗi khi CV không tồn tại hoặc đã bị xóa (404 Not Found)", async () => {
    vi.spyOn(resumeService, "getResumes").mockResolvedValue({
      data: mockResumes,
      page: 1,
      pageSize: 10,
      total: 2,
    });

    vi.spyOn(applicationService, "applyCandidateJob").mockRejectedValue(
      new ApiRequestError("RESUME_NOT_FOUND", "Resume not found", 404),
    );

    render(<JobApplyModal job={mockJob} isOpen={true} onClose={mockOnClose} onApplySuccess={mockOnApplySuccess} />);

    expect(await screen.findByText("CV_Frontend_NguyenVanA.pdf")).toBeInTheDocument();

    const submitBtn = screen.getByRole("button", { name: /Xác nhận nộp đơn/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByText("Hồ sơ CV đã chọn không tồn tại hoặc đã bị xóa.")).toBeInTheDocument();
  });

  it("reset hoàn toàn state (loading, error, success) khi modal mở lại", async () => {
    const getResumesSpy = vi.spyOn(resumeService, "getResumes").mockResolvedValue({
      data: mockResumes,
      page: 1,
      pageSize: 10,
      total: 2,
    });

    vi.spyOn(applicationService, "applyCandidateJob").mockResolvedValue({
      id: 501,
      job: { id: 101, title: "Kỹ sư Cầu nối Frontend" },
      candidate: { id: 10, fullName: "Nguyễn Văn A", email: "candidate@example.com" },
      resume: { id: 201, fileName: "CV_Frontend_NguyenVanA.pdf", parsingStatus: "SUCCESS" },
      status: "PENDING",
      createdAt: "2026-09-07T08:00:00Z",
      updatedAt: "2026-09-07T08:00:00Z",
    });

    const { rerender } = render(
      <JobApplyModal job={mockJob} isOpen={true} onClose={mockOnClose} onApplySuccess={mockOnApplySuccess} />,
    );

    expect(await screen.findByText("CV_Frontend_NguyenVanA.pdf")).toBeInTheDocument();

    // Nộp đơn thành công
    const submitBtn = screen.getByRole("button", { name: /Xác nhận nộp đơn/i });
    fireEvent.click(submitBtn);
    expect(await screen.findByText("Nộp hồ sơ thành công!")).toBeInTheDocument();

    // Đóng modal
    rerender(<JobApplyModal job={mockJob} isOpen={false} onClose={mockOnClose} onApplySuccess={mockOnApplySuccess} />);

    // Mở lại modal: phải thấy màn hình tải lại danh sách CV và không còn thông báo thành công cũ
    rerender(<JobApplyModal job={mockJob} isOpen={true} onClose={mockOnClose} onApplySuccess={mockOnApplySuccess} />);

    expect(getResumesSpy).toHaveBeenCalledTimes(2);
    expect(screen.queryByText("Nộp hồ sơ thành công!")).not.toBeInTheDocument();
    expect(await screen.findByText("CV_Frontend_NguyenVanA.pdf")).toBeInTheDocument();
  });

  it("đóng modal khi nhấn phím Escape", async () => {
    vi.spyOn(resumeService, "getResumes").mockResolvedValue({
      data: mockResumes,
      page: 1,
      pageSize: 10,
      total: 2,
    });

    render(<JobApplyModal job={mockJob} isOpen={true} onClose={mockOnClose} onApplySuccess={mockOnApplySuccess} />);

    const dialog = await screen.findByRole("dialog");
    fireEvent.keyDown(dialog, { key: "Escape", code: "Escape" });

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("hỗ trợ focus trap khi người dùng nhấn Tab / Shift+Tab trong modal", async () => {
    vi.spyOn(resumeService, "getResumes").mockResolvedValue({
      data: mockResumes,
      page: 1,
      pageSize: 10,
      total: 2,
    });

    render(<JobApplyModal job={mockJob} isOpen={true} onClose={mockOnClose} onApplySuccess={mockOnApplySuccess} />);

    const dialog = await screen.findByRole("dialog");
    const closeBtn = screen.getByRole("button", { name: "Đóng hộp thoại" });
    const submitBtn = screen.getByRole("button", { name: /Xác nhận nộp đơn/i });

    // Focus vào closeBtn (phần tử đầu tiên) rồi Shift+Tab -> vòng xuống submitBtn
    closeBtn.focus();
    expect(document.activeElement).toBe(closeBtn);

    fireEvent.keyDown(dialog, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(submitBtn);

    // Focus vào submitBtn (phần tử cuối) rồi Tab -> vòng lên closeBtn
    submitBtn.focus();
    fireEvent.keyDown(dialog, { key: "Tab", shiftKey: false });
    expect(document.activeElement).toBe(closeBtn);
  });
});
