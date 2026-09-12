import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { HrJobForm } from "../hr-job-form";
import { JobResponse } from "@/types/job";
import { ApiRequestError } from "@/services/api";

describe("components/job/hr-job-form.tsx", () => {
  const mockInitialJob: JobResponse = {
    id: 101,
    hrId: 5,
    title: "Senior Java Backend Engineer",
    description: "Phát triển hệ thống microservices",
    requirements: "3+ năm kinh nghiệm Java",
    benefits: "Lương thưởng cạnh tranh",
    location: "Hà Nội",
    deadline: "2026-12-31",
    jobStatus: "OPEN",
    version: 1,
    createdAt: "2026-09-01T08:00:00Z",
    updatedAt: "2026-09-01T08:00:00Z",
  };

  it("hiển thị lỗi validation khi submit form trống", async () => {
    const handleSubmit = vi.fn();
    render(<HrJobForm onSubmit={handleSubmit} />);

    const submitBtn = screen.getByRole("button", { name: /Đăng tin tuyển dụng/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByText("Vui lòng nhập tiêu đề công việc.")).toBeInTheDocument();
    expect(screen.getByText("Vui lòng nhập địa điểm làm việc.")).toBeInTheDocument();
    expect(screen.getByText("Vui lòng chọn hạn nộp hồ sơ.")).toBeInTheDocument();
    expect(screen.getByText("Vui lòng nhập mô tả công việc.")).toBeInTheDocument();
    expect(screen.getByText("Vui lòng nhập yêu cầu ứng viên.")).toBeInTheDocument();
    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it("hiển thị lỗi validation khi title hoặc location vượt quá 255 ký tự", async () => {
    const handleSubmit = vi.fn();
    render(<HrJobForm onSubmit={handleSubmit} />);

    const longString = "A".repeat(256);
    fireEvent.change(screen.getByLabelText(/Tiêu đề công việc/i), { target: { value: longString } });
    fireEvent.change(screen.getByLabelText(/Địa điểm làm việc/i), { target: { value: longString } });
    fireEvent.change(screen.getByLabelText(/Hạn nộp hồ sơ/i), { target: { value: "2026-12-31" } });
    fireEvent.change(screen.getByLabelText(/Mô tả công việc/i), { target: { value: "Mô tả hợp lệ" } });
    fireEvent.change(screen.getByLabelText(/Yêu cầu ứng viên/i), { target: { value: "Yêu cầu hợp lệ" } });

    fireEvent.click(screen.getByRole("button", { name: /Đăng tin tuyển dụng/i }));

    expect(await screen.findByText("Tiêu đề công việc không được vượt quá 255 ký tự.")).toBeInTheDocument();
    expect(screen.getByText("Địa điểm làm việc không được vượt quá 255 ký tự.")).toBeInTheDocument();
    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it("hiển thị lỗi validation khi deadline là ngày trong quá khứ", async () => {
    const handleSubmit = vi.fn();
    render(<HrJobForm onSubmit={handleSubmit} />);

    fireEvent.change(screen.getByLabelText(/Tiêu đề công việc/i), { target: { value: "Java Dev" } });
    fireEvent.change(screen.getByLabelText(/Địa điểm làm việc/i), { target: { value: "Hà Nội" } });
    fireEvent.change(screen.getByLabelText(/Hạn nộp hồ sơ/i), { target: { value: "2020-01-01" } });
    fireEvent.change(screen.getByLabelText(/Mô tả công việc/i), { target: { value: "Mô tả hợp lệ" } });
    fireEvent.change(screen.getByLabelText(/Yêu cầu ứng viên/i), { target: { value: "Yêu cầu hợp lệ" } });

    fireEvent.click(screen.getByRole("button", { name: /Đăng tin tuyển dụng/i }));

    expect(await screen.findByText("Hạn nộp hồ sơ phải là ngày hôm nay hoặc trong tương lai.")).toBeInTheDocument();
    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it("cho phép benefits để trống và submit thành công khi tạo mới", async () => {
    const handleSubmit = vi.fn().mockResolvedValue(undefined);
    render(<HrJobForm onSubmit={handleSubmit} />);

    fireEvent.change(screen.getByLabelText(/Tiêu đề công việc/i), { target: { value: "Golang Engineer" } });
    fireEvent.change(screen.getByLabelText(/Địa điểm làm việc/i), { target: { value: "Đà Nẵng" } });
    fireEvent.change(screen.getByLabelText(/Hạn nộp hồ sơ/i), { target: { value: "2026-12-31" } });
    fireEvent.change(screen.getByLabelText(/Mô tả công việc/i), { target: { value: "Phát triển Golang service" } });
    fireEvent.change(screen.getByLabelText(/Yêu cầu ứng viên/i), { target: { value: "2 năm Golang" } });

    fireEvent.click(screen.getByRole("button", { name: /Đăng tin tuyển dụng/i }));

    await waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledWith({
        title: "Golang Engineer",
        location: "Đà Nẵng",
        deadline: "2026-12-31",
        description: "Phát triển Golang service",
        requirements: "2 năm Golang",
        benefits: undefined,
      });
    });
  });

  it("điền sẵn dữ liệu và gửi version khi chỉnh sửa tin", async () => {
    const handleSubmit = vi.fn().mockResolvedValue(undefined);
    render(<HrJobForm initialData={mockInitialJob} onSubmit={handleSubmit} />);

    expect(screen.getByDisplayValue("Senior Java Backend Engineer")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Hà Nội")).toBeInTheDocument();
    expect(screen.getByDisplayValue("2026-12-31")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Tiêu đề công việc/i), {
      target: { value: "Lead Java Backend Engineer" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Cập nhật tin tuyển dụng/i }));

    await waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledWith({
        title: "Lead Java Backend Engineer",
        location: "Hà Nội",
        deadline: "2026-12-31",
        description: "Phát triển hệ thống microservices",
        requirements: "3+ năm kinh nghiệm Java",
        benefits: "Lương thưởng cạnh tranh",
        version: 1,
      });
    });
  });

  it("xử lý và hiển thị thông báo 409 Conflict kèm nút tải lại dữ liệu", async () => {
    const handleSubmit = vi.fn().mockRejectedValue(new ApiRequestError("CONFLICT", "Optimistic lock error", 409));
    const handleReload = vi.fn();

    render(<HrJobForm initialData={mockInitialJob} onSubmit={handleSubmit} onReload={handleReload} />);

    fireEvent.click(screen.getByRole("button", { name: /Cập nhật tin tuyển dụng/i }));

    expect(await screen.findByText("Xung đột phiên bản dữ liệu (409)")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Dữ liệu tin tuyển dụng đã được cập nhật ở nơi khác. Vui lòng tải lại dữ liệu mới nhất trước khi lưu.",
      ),
    ).toBeInTheDocument();

    const reloadBtn = screen.getByRole("button", { name: /Tải lại dữ liệu mới nhất/i });
    fireEvent.click(reloadBtn);
    expect(handleReload).toHaveBeenCalled();
  });

  it("hiển thị chi tiết lỗi 400 Bad Request từ Backend dưới từng input tương ứng", async () => {
    const handleSubmit = vi.fn().mockRejectedValue(
      new ApiRequestError("VALIDATION_FAILED", "Validation failed", 400, [
        { field: "title", issue: "Tiêu đề chứa từ khóa cấm từ backend." },
        { field: "location", issue: "Địa điểm không hợp lệ." },
      ]),
    );

    render(<HrJobForm initialData={mockInitialJob} onSubmit={handleSubmit} />);

    fireEvent.click(screen.getByRole("button", { name: /Cập nhật tin tuyển dụng/i }));

    expect(await screen.findByText("Tiêu đề chứa từ khóa cấm từ backend.")).toBeInTheDocument();
    expect(screen.getByText("Địa điểm không hợp lệ.")).toBeInTheDocument();
  });

  it("đồng bộ lại dữ liệu form khi initialData thay đổi từ ngoài (sau khi reload dữ liệu mới)", async () => {
    const handleSubmit = vi.fn().mockResolvedValue(undefined);
    const { rerender } = render(<HrJobForm initialData={mockInitialJob} onSubmit={handleSubmit} />);

    expect(screen.getByDisplayValue("Senior Java Backend Engineer")).toBeInTheDocument();

    const updatedJob: JobResponse = {
      ...mockInitialJob,
      title: "Updated Staff Java Engineer",
      location: "TP. Hồ Chí Minh",
      benefits: null,
      version: 2,
    };

    rerender(<HrJobForm initialData={updatedJob} onSubmit={handleSubmit} />);

    expect(screen.getByDisplayValue("Updated Staff Java Engineer")).toBeInTheDocument();
    expect(screen.getByDisplayValue("TP. Hồ Chí Minh")).toBeInTheDocument();
  });
});
