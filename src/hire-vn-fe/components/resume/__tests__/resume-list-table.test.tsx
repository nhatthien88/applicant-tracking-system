import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ResumeListTable } from "../resume-list-table";
import { ResumeResponse } from "@/types/resume";

describe("components/resume/resume-list-table.tsx", () => {
  const mockResumes: ResumeResponse[] = [
    {
      id: 1,
      candidateId: 10,
      filePath: "/storage/cv1.pdf",
      fileName: "CV_Pending.pdf",
      fileType: "application/pdf",
      fileSize: 10240,
      parsingStatus: "PENDING",
      createdAt: "2026-09-07T08:00:00Z",
      updatedAt: "2026-09-07T08:00:00Z",
    },
    {
      id: 2,
      candidateId: 10,
      filePath: "/storage/cv2.pdf",
      fileName: "CV_Processing.pdf",
      fileType: "application/pdf",
      fileSize: 20480,
      parsingStatus: "PROCESSING",
      createdAt: "2026-09-07T08:00:00Z",
      updatedAt: "2026-09-07T08:00:00Z",
    },
    {
      id: 3,
      candidateId: 10,
      filePath: "/storage/cv3.pdf",
      fileName: "CV_Success.pdf",
      fileType: "application/pdf",
      fileSize: 30720,
      parsingStatus: "SUCCESS",
      createdAt: "2026-09-07T08:00:00Z",
      updatedAt: "2026-09-07T08:00:00Z",
    },
    {
      id: 4,
      candidateId: 10,
      filePath: "/storage/cv4.pdf",
      fileName: "CV_Failed.pdf",
      fileType: "application/pdf",
      fileSize: 40960,
      parsingStatus: "FAILED",
      createdAt: "2026-09-07T08:00:00Z",
      updatedAt: "2026-09-07T08:00:00Z",
    },
  ];

  const mockOnDelete = vi.fn();
  const mockOnRetry = vi.fn();

  beforeEach(() => {
    vi.restoreAllMocks();
    mockOnDelete.mockReset();
    mockOnRetry.mockReset();
  });

  it("render chính xác đầy đủ 4 trạng thái trích xuất (PENDING, PROCESSING, SUCCESS, FAILED)", () => {
    render(
      <ResumeListTable
        resumes={mockResumes}
        onDelete={mockOnDelete}
        deletingId={null}
        onRetry={mockOnRetry}
        retryingId={null}
      />,
    );

    expect(screen.getByText("CV_Pending.pdf")).toBeInTheDocument();
    expect(screen.getByText("Đang chờ xử lý")).toBeInTheDocument();

    expect(screen.getByText("CV_Processing.pdf")).toBeInTheDocument();
    expect(screen.getByText("Đang trích xuất")).toBeInTheDocument();

    expect(screen.getByText("CV_Success.pdf")).toBeInTheDocument();
    expect(screen.getByText("Đã trích xuất")).toBeInTheDocument();

    expect(screen.getByText("CV_Failed.pdf")).toBeInTheDocument();
    expect(screen.getByText("Trích xuất thất bại")).toBeInTheDocument();
  });

  it("chỉ render nút thử lại trích xuất cho CV FAILED, không render cho PENDING, PROCESSING, SUCCESS", () => {
    render(
      <ResumeListTable
        resumes={mockResumes}
        onDelete={mockOnDelete}
        deletingId={null}
        onRetry={mockOnRetry}
        retryingId={null}
      />,
    );

    // CV FAILED có nút retry
    expect(screen.getByLabelText("Thử lại trích xuất tệp CV_Failed.pdf")).toBeInTheDocument();

    // CV PENDING, PROCESSING, SUCCESS không có nút retry
    expect(screen.queryByLabelText("Thử lại trích xuất tệp CV_Pending.pdf")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Thử lại trích xuất tệp CV_Processing.pdf")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Thử lại trích xuất tệp CV_Success.pdf")).not.toBeInTheDocument();
  });

  it("bấm nút retry gọi đúng hàm onRetry với resumeId tương ứng", () => {
    render(
      <ResumeListTable
        resumes={mockResumes}
        onDelete={mockOnDelete}
        deletingId={null}
        onRetry={mockOnRetry}
        retryingId={null}
      />,
    );

    const retryBtn = screen.getByLabelText("Thử lại trích xuất tệp CV_Failed.pdf");
    fireEvent.click(retryBtn);

    expect(mockOnRetry).toHaveBeenCalledTimes(1);
    expect(mockOnRetry).toHaveBeenCalledWith(4);
  });

  it("hiển thị loading và disabled trên nút retry khi retryingId khớp", () => {
    render(
      <ResumeListTable
        resumes={mockResumes}
        onDelete={mockOnDelete}
        deletingId={null}
        onRetry={mockOnRetry}
        retryingId={4}
      />,
    );

    const retryBtn = screen.getByLabelText("Thử lại trích xuất tệp CV_Failed.pdf");
    expect(retryBtn).toBeDisabled();
  });

  it("disable toàn bộ action xóa và retry của mọi hàng khi retryingId !== null", () => {
    render(
      <ResumeListTable
        resumes={mockResumes}
        onDelete={mockOnDelete}
        deletingId={null}
        onRetry={mockOnRetry}
        retryingId={4}
      />,
    );

    // Nút retry bị disabled
    expect(screen.getByLabelText("Thử lại trích xuất tệp CV_Failed.pdf")).toBeDisabled();

    // Tất cả nút xóa của các hàng đều bị disabled
    expect(screen.getByLabelText("Xóa tệp CV_Pending.pdf")).toBeDisabled();
    expect(screen.getByLabelText("Xóa tệp CV_Processing.pdf")).toBeDisabled();
    expect(screen.getByLabelText("Xóa tệp CV_Success.pdf")).toBeDisabled();
    expect(screen.getByLabelText("Xóa tệp CV_Failed.pdf")).toBeDisabled();
  });

  it("disable nút retry và các nút xóa khác khi deletingId !== null", () => {
    render(
      <ResumeListTable
        resumes={mockResumes}
        onDelete={mockOnDelete}
        deletingId={3}
        onRetry={mockOnRetry}
        retryingId={null}
      />,
    );

    // Nút retry bị disabled
    expect(screen.getByLabelText("Thử lại trích xuất tệp CV_Failed.pdf")).toBeDisabled();

    // Nút xóa của hàng khác bị disabled
    expect(screen.getByLabelText("Xóa tệp CV_Pending.pdf")).toBeDisabled();
  });

  it("disable cả nút xác nhận Xóa và Hủy trong bước xác nhận khi retryingId !== null", () => {
    const { rerender } = render(
      <ResumeListTable
        resumes={mockResumes}
        onDelete={mockOnDelete}
        deletingId={null}
        onRetry={mockOnRetry}
        retryingId={null}
      />,
    );

    // Mở popup xác nhận xóa cho CV 3
    const deleteBtn = screen.getByLabelText("Xóa tệp CV_Success.pdf");
    fireEvent.click(deleteBtn);

    expect(screen.getByText("Xác nhận xóa?")).toBeInTheDocument();

    // Giả lập hệ thống bắt đầu chạy retry ở hàng khác (retryingId = 4)
    rerender(
      <ResumeListTable
        resumes={mockResumes}
        onDelete={mockOnDelete}
        deletingId={null}
        onRetry={mockOnRetry}
        retryingId={4}
      />,
    );

    const confirmBtn = screen.getByRole("button", { name: "Xóa" });
    const cancelBtn = screen.getByRole("button", { name: "Hủy" });

    expect(confirmBtn).toBeDisabled();
    expect(cancelBtn).toBeDisabled();
  });

  it("hiển thị thông báo trung tính cập nhật khi có CV ở trạng thái FAILED", () => {
    render(
      <ResumeListTable
        resumes={mockResumes}
        onDelete={mockOnDelete}
        deletingId={null}
        onRetry={mockOnRetry}
        retryingId={null}
      />,
    );

    expect(
      screen.getByText(
        "Một số bản CV trích xuất không thành công. Bạn có thể thử lại trích xuất hoặc xóa và tải lên tệp khác.",
      ),
    ).toBeInTheDocument();
  });

  it("cho phép người dùng hủy bỏ xác nhận xóa", () => {
    render(
      <ResumeListTable
        resumes={mockResumes}
        onDelete={mockOnDelete}
        deletingId={null}
        onRetry={mockOnRetry}
        retryingId={null}
      />,
    );

    const deleteBtn = screen.getByLabelText(/Xóa tệp CV_Success.pdf/i);
    fireEvent.click(deleteBtn);

    expect(screen.getByText("Xác nhận xóa?")).toBeInTheDocument();

    const cancelBtn = screen.getByRole("button", { name: "Hủy" });
    fireEvent.click(cancelBtn);

    expect(screen.queryByText("Xác nhận xóa?")).not.toBeInTheDocument();
    expect(mockOnDelete).not.toHaveBeenCalled();
  });
});
