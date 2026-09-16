import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ResumeReviewForm } from "../resume-review-form";
import * as resumeService from "@/services/resume-service";
import { ResumeReviewResponse } from "@/types/resume";
import { ApiRequestError } from "@/services/api";

describe("components/resume/resume-review-form", () => {
  const mockParsedResume: ResumeReviewResponse = {
    id: 1,
    version: 1,
    fullName: "Nguyễn Văn A",
    email: "nguyenvana@example.com",
    phoneNumber: "0901234567",
    summary: "Senior Java Developer",
    skills: ["Java", "Spring Boot"],
    experiences: [
      {
        company: "FPT Software",
        position: "Backend Developer",
        startDate: "2021-01-01",
        endDate: "2023-01-01",
        description: "Làm việc với microservices",
      },
    ],
    educations: [
      {
        school: "Đại học Bách Khoa",
        degree: "Kỹ sư",
        major: "CNTT",
        startDate: "2016-09-01",
        endDate: "2021-06-30",
      },
    ],
    extractionResult: null,
    reviewStatus: "PENDING_REVIEW",
    reviewedAt: null,
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("render đúng dữ liệu khởi tạo của form từ parsed resume", () => {
    render(
      <ResumeReviewForm
        parsedResume={mockParsedResume}
        jobId={101}
        applicationId={501}
        onSaveSuccess={vi.fn()}
        onReloadRequested={vi.fn()}
      />,
    );

    expect(screen.getByDisplayValue("Nguyễn Văn A")).toBeInTheDocument();
    expect(screen.getByDisplayValue("nguyenvana@example.com")).toBeInTheDocument();
    expect(screen.getByDisplayValue("0901234567")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Senior Java Developer")).toBeInTheDocument();
    expect(screen.getByText("Java")).toBeInTheDocument();
    expect(screen.getByText("Spring Boot")).toBeInTheDocument();
    expect(screen.getByDisplayValue("FPT Software")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Đại học Bách Khoa")).toBeInTheDocument();
    expect(screen.getByText("Chưa xác nhận")).toBeInTheDocument();
    expect(screen.getByText("Biên tập & Xác nhận CV")).toBeInTheDocument();
    expect(
      screen.queryByText(/Rà soát và hiệu chỉnh thông tin CV trước khi đưa vào hệ thống xếp hạng và khớp việc làm/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Lưu ý: Xác nhận hồ sơ sẽ đánh dấu CV là đã được HR kiểm tra \(REVIEWED\)/i),
    ).not.toBeInTheDocument();
  });

  it("cho phép thêm và xóa kỹ năng", () => {
    render(
      <ResumeReviewForm
        parsedResume={mockParsedResume}
        jobId={101}
        applicationId={501}
        onSaveSuccess={vi.fn()}
        onReloadRequested={vi.fn()}
      />,
    );

    // Thêm kỹ năng mới
    const input = screen.getByPlaceholderText(/Nhập tên kỹ năng mới/i);
    fireEvent.change(input, { target: { value: "PostgreSQL" } });
    const addBtn = screen.getByRole("button", { name: /^Thêm$/i });
    fireEvent.click(addBtn);

    expect(screen.getByText("PostgreSQL")).toBeInTheDocument();

    // Xóa kỹ năng Java
    const removeJavaBtn = screen.getByTitle("Xóa kỹ năng Java");
    fireEvent.click(removeJavaBtn);

    expect(screen.queryByText("Java")).not.toBeInTheDocument();
  });

  it("cho phép thêm và xóa mục kinh nghiệm / học vấn", () => {
    render(
      <ResumeReviewForm
        parsedResume={mockParsedResume}
        jobId={101}
        applicationId={501}
        onSaveSuccess={vi.fn()}
        onReloadRequested={vi.fn()}
      />,
    );

    // Thêm kinh nghiệm
    const addExpBtn = screen.getByRole("button", { name: /Thêm mục kinh nghiệm/i });
    fireEvent.click(addExpBtn);

    expect(screen.getByText("Kinh nghiệm #2")).toBeInTheDocument();

    // Thêm học vấn
    const addEduBtn = screen.getByRole("button", { name: /Thêm mục học vấn/i });
    fireEvent.click(addEduBtn);

    expect(screen.getByText("Học vấn #2")).toBeInTheDocument();
  });

  it("cho phép xóa trắng Họ tên và Email, gửi null lên Backend hợp lệ", async () => {
    const reviewSpy = vi.spyOn(resumeService, "reviewParsedResume").mockResolvedValue({
      ...mockParsedResume,
      fullName: null,
      email: null,
      version: 2,
    });

    render(
      <ResumeReviewForm
        parsedResume={mockParsedResume}
        jobId={101}
        applicationId={501}
        onSaveSuccess={vi.fn()}
        onReloadRequested={vi.fn()}
      />,
    );

    const nameInput = screen.getByLabelText(/Họ và tên/i);
    fireEvent.change(nameInput, { target: { value: "" } });

    const emailInput = screen.getByLabelText(/Địa chỉ Email/i);
    fireEvent.change(emailInput, { target: { value: "" } });

    const submitBtn = screen.getByRole("button", { name: /Lưu và xác nhận hồ sơ/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(reviewSpy).toHaveBeenCalledWith(
        101,
        501,
        expect.objectContaining({
          version: 1,
          fullName: null,
          email: null,
        }),
      );
    });
  });

  it("hiển thị lỗi client validation khi email sai định dạng hoặc vượt quá độ dài", async () => {
    const reviewSpy = vi.spyOn(resumeService, "reviewParsedResume");

    render(
      <ResumeReviewForm
        parsedResume={mockParsedResume}
        jobId={101}
        applicationId={501}
        onSaveSuccess={vi.fn()}
        onReloadRequested={vi.fn()}
      />,
    );

    const emailInput = screen.getByLabelText(/Địa chỉ Email/i);
    fireEvent.change(emailInput, { target: { value: "invalid-email" } });

    const submitBtn = screen.getByRole("button", { name: /Lưu và xác nhận hồ sơ/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByText("Địa chỉ Email không đúng định dạng.")).toBeInTheDocument();
    expect(reviewSpy).not.toHaveBeenCalled();

    // Vượt quá 255 ký tự họ tên
    const nameInput = screen.getByLabelText(/Họ và tên/i);
    fireEvent.change(nameInput, { target: { value: "a".repeat(256) } });
    fireEvent.change(emailInput, { target: { value: "valid@email.com" } });
    fireEvent.click(submitBtn);

    expect(await screen.findByText("Họ và tên không được vượt quá 255 ký tự.")).toBeInTheDocument();
    expect(reviewSpy).not.toHaveBeenCalled();
  });

  it("submit thành công gửi đúng payload và version, kích hoạt onSaveSuccess", async () => {
    const updatedResponse: ResumeReviewResponse = {
      ...mockParsedResume,
      version: 2,
      reviewStatus: "REVIEWED",
      reviewedAt: "2026-09-07T11:00:00Z",
    };

    const reviewSpy = vi.spyOn(resumeService, "reviewParsedResume").mockResolvedValue(updatedResponse);
    const onSaveSuccessMock = vi.fn();

    render(
      <ResumeReviewForm
        parsedResume={mockParsedResume}
        jobId={101}
        applicationId={501}
        onSaveSuccess={onSaveSuccessMock}
        onReloadRequested={vi.fn()}
      />,
    );

    const submitBtn = screen.getByRole("button", { name: /Lưu và xác nhận hồ sơ/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(reviewSpy).toHaveBeenCalledWith(
        101,
        501,
        expect.objectContaining({
          version: 1,
          fullName: "Nguyễn Văn A",
          email: "nguyenvana@example.com",
          skills: ["Java", "Spring Boot"],
          experiences: expect.any(Array),
          educations: expect.any(Array),
        }),
      );
    });

    expect(onSaveSuccessMock).toHaveBeenCalledWith(updatedResponse);
  });

  it("xử lý lỗi 409 Conflict và hỗ trợ bấm Tải lại dữ liệu mới nhất", async () => {
    vi.spyOn(resumeService, "reviewParsedResume").mockRejectedValue(
      new ApiRequestError("CONFLICT", "Version conflict", 409),
    );
    const onReloadMock = vi.fn();

    render(
      <ResumeReviewForm
        parsedResume={mockParsedResume}
        jobId={101}
        applicationId={501}
        onSaveSuccess={vi.fn()}
        onReloadRequested={onReloadMock}
      />,
    );

    const submitBtn = screen.getByRole("button", { name: /Lưu và xác nhận hồ sơ/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByText(/Xung đột dữ liệu \(Phiên bản đã thay đổi\)/i)).toBeInTheDocument();

    const reloadBtn = screen.getByRole("button", { name: /Tải lại dữ liệu mới nhất/i });
    fireEvent.click(reloadBtn);

    expect(onReloadMock).toHaveBeenCalledTimes(1);
  });
});
