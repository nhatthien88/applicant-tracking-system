import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ApplicationStatusHistory } from "../application-status-history";
import * as appService from "@/services/application-service";
import { ApiRequestError } from "@/services/api";

describe("components/application/application-status-history", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("hiển thị EmptyState 'Chưa có quyết định trạng thái nào' khi chưa có bản ghi lịch sử", async () => {
    vi.spyOn(appService, "getHrApplicationStatusHistory").mockResolvedValue({
      data: [],
      page: 1,
      pageSize: 5,
      total: 0,
    });

    render(<ApplicationStatusHistory jobId={101} applicationId={501} />);

    await waitFor(() => {
      expect(screen.getByText("Chưa có quyết định trạng thái nào")).toBeInTheDocument();
      expect(screen.getByText("Lịch sử sẽ được ghi nhận khi có sự thay đổi trạng thái xét duyệt.")).toBeInTheDocument();
    });
  });

  it("hiển thị danh sách timeline lịch sử khi có dữ liệu", async () => {
    vi.spyOn(appService, "getHrApplicationStatusHistory").mockResolvedValue({
      data: [
        {
          id: 1,
          fromStatus: "PENDING",
          toStatus: "ACCEPTED",
          changedByUserId: 42,
          changedAt: "2026-09-07T10:30:00Z",
        },
      ],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    render(<ApplicationStatusHistory jobId={101} applicationId={501} />);

    await waitFor(() => {
      expect(screen.getByText("Chờ xử lý")).toBeInTheDocument();
      expect(screen.getByText("Được chấp nhận")).toBeInTheDocument();
      expect(screen.getByText("Người cập nhật #42")).toBeInTheDocument();
    });
  });

  it("hiển thị ErrorState và hỗ trợ bấm Tải lại khi API gặp lỗi", async () => {
    vi.spyOn(appService, "getHrApplicationStatusHistory").mockRejectedValueOnce(
      new ApiRequestError("SERVER_ERROR", "Lỗi máy chủ nội bộ", 500),
    );

    render(<ApplicationStatusHistory jobId={101} applicationId={501} />);

    await waitFor(() => {
      expect(screen.getByText("Lỗi máy chủ nội bộ")).toBeInTheDocument();
    });

    // Mock thành công cho lần thử lại
    vi.spyOn(appService, "getHrApplicationStatusHistory").mockResolvedValue({
      data: [
        {
          id: 2,
          fromStatus: "PENDING",
          toStatus: "REJECTED",
          changedByUserId: 15,
          changedAt: "2026-09-07T11:00:00Z",
        },
      ],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }));

    await waitFor(() => {
      expect(screen.getByText("Bị từ chối")).toBeInTheDocument();
      expect(screen.getByText("Người cập nhật #15")).toBeInTheDocument();
      expect(screen.queryByText("Lỗi máy chủ nội bộ")).not.toBeInTheDocument();
    });
  });

  it("hỗ trợ chuyển trang khi tổng số sự kiện lớn hơn PAGE_SIZE (5)", async () => {
    vi.spyOn(appService, "getHrApplicationStatusHistory")
      .mockResolvedValueOnce({
        data: [
          {
            id: 1,
            fromStatus: "PENDING",
            toStatus: "ACCEPTED",
            changedByUserId: 42,
            changedAt: "2026-09-07T08:00:00Z",
          },
        ],
        page: 1,
        pageSize: 5,
        total: 7, // 2 pages
      })
      .mockResolvedValueOnce({
        data: [
          {
            id: 6,
            fromStatus: "ACCEPTED",
            toStatus: "REJECTED",
            changedByUserId: 99,
            changedAt: "2026-09-07T12:00:00Z",
          },
        ],
        page: 2,
        pageSize: 5,
        total: 7,
      });

    render(<ApplicationStatusHistory jobId={101} applicationId={501} />);

    await waitFor(() => {
      expect(screen.getByText("Trang 1 / 2 (7 sự kiện)")).toBeInTheDocument();
    });

    // Chuyển sang trang 2
    fireEvent.click(screen.getByRole("button", { name: "Trang tiếp" }));

    await waitFor(() => {
      expect(appService.getHrApplicationStatusHistory).toHaveBeenCalledWith(101, 501, 1, 5, undefined);
      expect(screen.getByText("Người cập nhật #99")).toBeInTheDocument();
    });
  });

  it("tự động tải trang cuối cùng khi refreshTrigger tăng lên và có nhiều trang", async () => {
    vi.spyOn(appService, "getHrApplicationStatusHistory")
      .mockResolvedValueOnce({
        data: [
          {
            id: 1,
            fromStatus: "PENDING",
            toStatus: "ACCEPTED",
            changedByUserId: 42,
            changedAt: "2026-09-07T08:00:00Z",
          },
        ],
        page: 1,
        pageSize: 5,
        total: 1,
      })
      .mockResolvedValueOnce({
        data: [],
        page: 1,
        pageSize: 5,
        total: 8, // 8 items = 2 pages
      })
      .mockResolvedValueOnce({
        data: [
          {
            id: 8,
            fromStatus: "PENDING",
            toStatus: "ACCEPTED",
            changedByUserId: 42,
            changedAt: "2026-09-07T14:00:00Z",
          },
        ],
        page: 2,
        pageSize: 5,
        total: 8,
      });

    const { rerender } = render(<ApplicationStatusHistory jobId={101} applicationId={501} refreshTrigger={0} />);

    await waitFor(() => {
      expect(screen.getByText("Người cập nhật #42")).toBeInTheDocument();
    });

    // Trigger update status
    rerender(<ApplicationStatusHistory jobId={101} applicationId={501} refreshTrigger={1} />);

    await waitFor(() => {
      expect(screen.getByText("Trang 2 / 2 (8 sự kiện)")).toBeInTheDocument();
      expect(screen.getByText("Người cập nhật #42")).toBeInTheDocument();
    });
  });

  it("hiển thị ErrorState và không nuốt lỗi khi refreshTrigger thay đổi mà API tải lịch sử thất bại", async () => {
    vi.spyOn(appService, "getHrApplicationStatusHistory")
      .mockResolvedValueOnce({
        data: [
          {
            id: 1,
            fromStatus: "PENDING",
            toStatus: "ACCEPTED",
            changedByUserId: 42,
            changedAt: "2026-09-07T08:00:00Z",
          },
        ],
        page: 1,
        pageSize: 5,
        total: 1,
      })
      .mockRejectedValueOnce(new ApiRequestError("SERVER_ERROR", "Lỗi tải lịch sử sau khi quyết định", 500));

    const { rerender } = render(<ApplicationStatusHistory jobId={101} applicationId={501} refreshTrigger={0} />);

    await waitFor(() => {
      expect(screen.getByText("Người cập nhật #42")).toBeInTheDocument();
    });

    // Trigger update status -> gặp lỗi
    rerender(<ApplicationStatusHistory jobId={101} applicationId={501} refreshTrigger={1} />);

    await waitFor(() => {
      expect(screen.getByText("Lỗi tải lịch sử sau khi quyết định")).toBeInTheDocument();
    });

    // Bấm Thử lại thành công -> xóa lỗi và hiện lại timeline
    vi.spyOn(appService, "getHrApplicationStatusHistory").mockResolvedValueOnce({
      data: [
        {
          id: 2,
          fromStatus: "PENDING",
          toStatus: "REJECTED",
          changedByUserId: 99,
          changedAt: "2026-09-07T15:00:00Z",
        },
      ],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }));

    await waitFor(() => {
      expect(screen.queryByText("Lỗi tải lịch sử sau khi quyết định")).not.toBeInTheDocument();
      expect(screen.getByText("Người cập nhật #99")).toBeInTheDocument();
    });
  });

  it("xóa banner lỗi cũ khi refreshTrigger kích hoạt tải thành công", async () => {
    // Lần đầu tải lỗi
    vi.spyOn(appService, "getHrApplicationStatusHistory").mockRejectedValueOnce(
      new ApiRequestError("SERVER_ERROR", "Lỗi kết nối ban đầu", 500),
    );

    const { rerender } = render(<ApplicationStatusHistory jobId={101} applicationId={501} refreshTrigger={0} />);

    await waitFor(() => {
      expect(screen.getByText("Lỗi kết nối ban đầu")).toBeInTheDocument();
    });

    // Quyết định xong, refreshTrigger tăng lên và tải thành công
    vi.spyOn(appService, "getHrApplicationStatusHistory").mockResolvedValueOnce({
      data: [
        {
          id: 1,
          fromStatus: "PENDING",
          toStatus: "ACCEPTED",
          changedByUserId: 42,
          changedAt: "2026-09-07T16:00:00Z",
        },
      ],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    rerender(<ApplicationStatusHistory jobId={101} applicationId={501} refreshTrigger={1} />);

    await waitFor(() => {
      expect(screen.queryByText("Lỗi kết nối ban đầu")).not.toBeInTheDocument();
      expect(screen.getByText("Người cập nhật #42")).toBeInTheDocument();
    });
  });
});
