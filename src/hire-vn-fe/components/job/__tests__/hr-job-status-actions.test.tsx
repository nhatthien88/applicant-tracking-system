import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { HrJobStatusActions } from "../hr-job-status-actions";
import { JobResponse } from "@/types/job";
import { ApiRequestError } from "@/services/api";

describe("components/job/hr-job-status-actions.tsx", () => {
  const baseJob: JobResponse = {
    id: 101,
    hrId: 5,
    title: "Senior Java Backend Engineer",
    description: "Mô tả",
    requirements: "Yêu cầu",
    benefits: "Quyền lợi",
    location: "Hà Nội",
    deadline: "2026-12-31",
    jobStatus: "DRAFT",
    version: 1,
    createdAt: "2026-09-01T08:00:00Z",
    updatedAt: "2026-09-01T08:00:00Z",
  };

  it("render nút 'Mở tuyển dụng' và 'Đóng tin' khi job ở trạng thái DRAFT", () => {
    render(<HrJobStatusActions job={{ ...baseJob, jobStatus: "DRAFT" }} onStatusChange={vi.fn()} />);

    expect(screen.getByRole("button", { name: /Mở tuyển dụng/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Đóng tin/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Tạm dừng/i })).not.toBeInTheDocument();
  });

  it("render nút 'Tạm dừng nhận đơn' và 'Đóng tin' khi job ở trạng thái OPEN", () => {
    render(<HrJobStatusActions job={{ ...baseJob, jobStatus: "OPEN" }} onStatusChange={vi.fn()} />);

    expect(screen.getByRole("button", { name: /Tạm dừng nhận đơn/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Đóng tin/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Mở tuyển dụng/i })).not.toBeInTheDocument();
  });

  it("render nút 'Mở lại tuyển dụng' và 'Đóng tin' khi job ở trạng thái PAUSED", () => {
    render(<HrJobStatusActions job={{ ...baseJob, jobStatus: "PAUSED" }} onStatusChange={vi.fn()} />);

    expect(screen.getByRole("button", { name: /Mở lại tuyển dụng/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Đóng tin/i })).toBeInTheDocument();
  });

  it("không render bất kỳ nút chuyển trạng thái nào khi job ở trạng thái CLOSED", () => {
    render(<HrJobStatusActions job={{ ...baseJob, jobStatus: "CLOSED" }} onStatusChange={vi.fn()} />);

    expect(
      screen.getByText("Tin tuyển dụng này đã đóng. Không thể chỉnh sửa hoặc chuyển trạng thái."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("yêu cầu xác nhận trước khi thực hiện chuyển trạng thái", async () => {
    const handleStatusChange = vi.fn().mockResolvedValue(undefined);
    render(<HrJobStatusActions job={{ ...baseJob, jobStatus: "DRAFT" }} onStatusChange={handleStatusChange} />);

    // Click Mở tuyển
    fireEvent.click(screen.getByRole("button", { name: /Mở tuyển dụng/i }));

    // Hộp xác nhận xuất hiện
    expect(screen.getByText(/Xác nhận chuyển trạng thái sang "Đang tuyển"\?/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Xác nhận chuyển/i })).toBeInTheDocument();
    expect(handleStatusChange).not.toHaveBeenCalled();

    // Click Xác nhận
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận chuyển/i }));

    await waitFor(() => {
      expect(handleStatusChange).toHaveBeenCalledWith("OPEN");
    });
  });

  it("xử lý và hiển thị thông báo 409 Conflict khi đổi trạng thái bị xung đột phiên bản", async () => {
    const handleStatusChange = vi.fn().mockRejectedValue(new ApiRequestError("CONFLICT", "Optimistic lock error", 409));
    const handleReload = vi.fn();

    render(
      <HrJobStatusActions
        job={{ ...baseJob, jobStatus: "OPEN" }}
        onStatusChange={handleStatusChange}
        onReload={handleReload}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Tạm dừng nhận đơn/i }));
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận chuyển/i }));

    expect(await screen.findByText("Xung đột phiên bản dữ liệu (409)")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Trạng thái tin tuyển dụng đã bị thay đổi ở nơi khác. Vui lòng tải lại dữ liệu mới nhất trước khi thực hiện lại.",
      ),
    ).toBeInTheDocument();

    const reloadBtn = screen.getByRole("button", { name: /Tải lại dữ liệu mới nhất/i });
    fireEvent.click(reloadBtn);
    expect(handleReload).toHaveBeenCalled();
  });

  it("hiển thị lỗi 400 Bad Request khi chuyển trạng thái không hợp lệ", async () => {
    const handleStatusChange = vi
      .fn()
      .mockRejectedValue(new ApiRequestError("INVALID_TRANSITION", "Chuyển trạng thái không hợp lệ", 400));

    render(<HrJobStatusActions job={{ ...baseJob, jobStatus: "OPEN" }} onStatusChange={handleStatusChange} />);

    fireEvent.click(screen.getByRole("button", { name: /Tạm dừng nhận đơn/i }));
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận chuyển/i }));

    expect(await screen.findByText("Chuyển trạng thái không hợp lệ")).toBeInTheDocument();
  });
});
