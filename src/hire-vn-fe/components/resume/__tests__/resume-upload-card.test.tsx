import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ResumeUploadCard } from "../resume-upload-card";
import * as resumeService from "@/services/resume-service";
import { ApiRequestError } from "@/services/api";

describe("components/resume/resume-upload-card.tsx", () => {
  const mockOnUploadSuccess = vi.fn();

  beforeEach(() => {
    vi.restoreAllMocks();
    mockOnUploadSuccess.mockReset();
  });

  it("hiển thị cảnh báo và disable input khi đã đạt giới hạn 3 CV", () => {
    render(<ResumeUploadCard currentCount={3} onUploadSuccess={mockOnUploadSuccess} />);

    expect(screen.getByText(/Bạn đã đạt số lượng tối đa 3 CV hoạt động/i)).toBeInTheDocument();

    const fileInput = screen.getByLabelText(/Chọn tệp CV/i);
    expect(fileInput).toBeDisabled();

    const submitBtn = screen.getByRole("button", { name: /Tải lên CV/i });
    expect(submitBtn).toBeDisabled();
  });

  it("từ chối tệp không phải định dạng PDF", async () => {
    render(<ResumeUploadCard currentCount={1} onUploadSuccess={mockOnUploadSuccess} />);

    const fileInput = screen.getByLabelText(/Chọn tệp CV/i);
    const nonPdfFile = new File(["word content"], "resume.docx", {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });

    fireEvent.change(fileInput, { target: { files: [nonPdfFile] } });

    expect(await screen.findByText("Chỉ chấp nhận tệp định dạng PDF (.pdf).")).toBeInTheDocument();
  });

  it("từ chối tệp rỗng 0 bytes", async () => {
    render(<ResumeUploadCard currentCount={1} onUploadSuccess={mockOnUploadSuccess} />);

    const fileInput = screen.getByLabelText(/Chọn tệp CV/i);
    const emptyFile = new File([], "empty.pdf", { type: "application/pdf" });

    fireEvent.change(fileInput, { target: { files: [emptyFile] } });

    expect(await screen.findByText(/Tệp được chọn không có nội dung \(0 bytes\)/i)).toBeInTheDocument();
  });

  it("từ chối tệp vượt quá 5 MB", async () => {
    render(<ResumeUploadCard currentCount={1} onUploadSuccess={mockOnUploadSuccess} />);

    const fileInput = screen.getByLabelText(/Chọn tệp CV/i);
    // Create large dummy content > 5MB
    const largeBlob = new Blob([new Uint8Array(5.5 * 1024 * 1024)]);
    const largeFile = new File([largeBlob], "huge.pdf", { type: "application/pdf" });

    fireEvent.change(fileInput, { target: { files: [largeFile] } });

    expect(await screen.findByText("Dung lượng tệp vượt quá giới hạn 5 MB.")).toBeInTheDocument();
  });

  it("tải lên thành công và gọi onUploadSuccess", async () => {
    const mockResume = {
      id: 1,
      candidateId: 10,
      filePath: "/resumes/cv.pdf",
      fileName: "my_cv.pdf",
      fileType: "application/pdf",
      fileSize: 10240,
      parsingStatus: "PENDING" as const,
      createdAt: "2026-09-07T08:00:00Z",
      updatedAt: "2026-09-07T08:00:00Z",
    };

    vi.spyOn(resumeService, "uploadResume").mockResolvedValue(mockResume);

    render(<ResumeUploadCard currentCount={1} onUploadSuccess={mockOnUploadSuccess} />);

    const fileInput = screen.getByLabelText(/Chọn tệp CV/i);
    const validFile = new File(["valid-pdf-content"], "my_cv.pdf", { type: "application/pdf" });

    fireEvent.change(fileInput, { target: { files: [validFile] } });

    const submitBtn = screen.getByRole("button", { name: /Tải lên CV/i });
    expect(submitBtn).not.toBeDisabled();

    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(resumeService.uploadResume).toHaveBeenCalledWith(validFile);
      expect(mockOnUploadSuccess).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Đã tải lên tệp "my_cv.pdf" thành công.')).toBeInTheDocument();
    });
  });

  it("hiển thị lỗi từ server khi upload thất bại (400)", async () => {
    vi.spyOn(resumeService, "uploadResume").mockRejectedValue(
      new ApiRequestError("LIMIT_REACHED", "Tài khoản đã đạt giới hạn 3 CV", 400),
    );

    render(<ResumeUploadCard currentCount={1} onUploadSuccess={mockOnUploadSuccess} />);

    const fileInput = screen.getByLabelText(/Chọn tệp CV/i);
    const validFile = new File(["valid-pdf-content"], "my_cv.pdf", { type: "application/pdf" });

    fireEvent.change(fileInput, { target: { files: [validFile] } });

    const submitBtn = screen.getByRole("button", { name: /Tải lên CV/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByText("Tài khoản đã đạt giới hạn 3 CV")).toBeInTheDocument();
    expect(mockOnUploadSuccess).not.toHaveBeenCalled();
  });
});
