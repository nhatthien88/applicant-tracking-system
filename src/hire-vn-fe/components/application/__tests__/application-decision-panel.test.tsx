import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { ApplicationDecisionPanel } from "../application-decision-panel";
import * as appService from "@/services/application-service";
import { ApiRequestError } from "@/services/api";

describe("components/application/application-decision-panel", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("render 2 nút Chấp nhận/Từ chối khi đơn ở trạng thái PENDING", () => {
    const onStatusUpdated = vi.fn();
    render(
      <ApplicationDecisionPanel
        jobId={101}
        applicationId={501}
        currentStatus="PENDING"
        isResumeReviewed={true}
        onStatusUpdated={onStatusUpdated}
      />,
    );

    expect(screen.getByRole("button", { name: /Chấp nhận hồ sơ/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Từ chối hồ sơ/i })).toBeInTheDocument();
  });

  it("hiển thị cảnh báo và disable 2 nút Chấp nhận/Từ chối khi CV chưa được HR xác nhận rà soát (isResumeReviewed = false)", () => {
    const onStatusUpdated = vi.fn();
    render(
      <ApplicationDecisionPanel
        jobId={101}
        applicationId={501}
        currentStatus="PENDING"
        isResumeReviewed={false}
        onStatusUpdated={onStatusUpdated}
      />,
    );

    expect(screen.getByText(/Hồ sơ CV chưa được HR xác nhận rà soát dữ liệu AI/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Chấp nhận hồ sơ/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Từ chối hồ sơ/i })).toBeDisabled();
  });

  it("mở modal xác nhận khi bấm Chấp nhận hồ sơ và cho phép hủy bỏ", () => {
    const onStatusUpdated = vi.fn();
    render(
      <ApplicationDecisionPanel
        jobId={101}
        applicationId={501}
        currentStatus="PENDING"
        isResumeReviewed={true}
        onStatusUpdated={onStatusUpdated}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Chấp nhận hồ sơ/i }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText(/Xác nhận quyết định tuyển dụng/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/CHẤP NHẬN/i)).toBeInTheDocument();

    // Bấm Hủy bỏ -> Đóng modal
    fireEvent.click(within(dialog).getByRole("button", { name: /Hủy bỏ/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onStatusUpdated).not.toHaveBeenCalled();
  });

  it("gọi updateHrApplicationStatus khi xác nhận CHẤP NHẬN và trigger onStatusUpdated", async () => {
    const onStatusUpdated = vi.fn();
    vi.spyOn(appService, "updateHrApplicationStatus").mockResolvedValue("ACCEPTED");

    render(
      <ApplicationDecisionPanel
        jobId={101}
        applicationId={501}
        currentStatus="PENDING"
        isResumeReviewed={true}
        onStatusUpdated={onStatusUpdated}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Chấp nhận hồ sơ/i }));
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận quyết định/i }));

    await waitFor(() => {
      expect(appService.updateHrApplicationStatus).toHaveBeenCalledWith(101, 501, "ACCEPTED");
      expect(onStatusUpdated).toHaveBeenCalledWith("ACCEPTED");
    });
  });

  it("gọi updateHrApplicationStatus khi xác nhận TỪ CHỐI và trigger onStatusUpdated", async () => {
    const onStatusUpdated = vi.fn();
    vi.spyOn(appService, "updateHrApplicationStatus").mockResolvedValue("REJECTED");

    render(
      <ApplicationDecisionPanel
        jobId={101}
        applicationId={501}
        currentStatus="PENDING"
        isResumeReviewed={true}
        onStatusUpdated={onStatusUpdated}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Từ chối hồ sơ/i }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/TỪ CHỐI/i)).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: /Xác nhận quyết định/i }));

    await waitFor(() => {
      expect(appService.updateHrApplicationStatus).toHaveBeenCalledWith(101, 501, "REJECTED");
      expect(onStatusUpdated).toHaveBeenCalledWith("REJECTED");
    });
  });

  it("hiển thị lỗi từ backend khi cập nhật thất bại và map đúng mã lỗi tiếng Việt", async () => {
    const onStatusUpdated = vi.fn();
    vi.spyOn(appService, "updateHrApplicationStatus").mockRejectedValue(
      new ApiRequestError("INVALID_STATUS_TRANSITION", "Invalid status transition from PENDING", 400),
    );

    render(
      <ApplicationDecisionPanel
        jobId={101}
        applicationId={501}
        currentStatus="PENDING"
        isResumeReviewed={true}
        onStatusUpdated={onStatusUpdated}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Chấp nhận hồ sơ/i }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /Xác nhận quyết định/i }));

    await waitFor(() => {
      expect(within(dialog).getByText("Chuyển đổi trạng thái đơn ứng tuyển không hợp lệ.")).toBeInTheDocument();
      expect(onStatusUpdated).not.toHaveBeenCalled();
    });
  });

  it("dịch thông báo lỗi tiếng Anh từ Backend (BR-03: Parsed resume must be reviewed) sang tiếng Việt", async () => {
    const onStatusUpdated = vi.fn();
    vi.spyOn(appService, "updateHrApplicationStatus").mockRejectedValue(
      new ApiRequestError("UNREVIEWED_RESUME", "Parsed resume must be reviewed before deciding on application", 400),
    );

    render(
      <ApplicationDecisionPanel
        jobId={101}
        applicationId={501}
        currentStatus="PENDING"
        isResumeReviewed={true}
        onStatusUpdated={onStatusUpdated}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Chấp nhận hồ sơ/i }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /Xác nhận quyết định/i }));

    await waitFor(() => {
      expect(
        within(dialog).getByText("Hồ sơ CV phải được HR xác nhận rà soát trước khi đưa ra quyết định tuyển dụng."),
      ).toBeInTheDocument();
      expect(onStatusUpdated).not.toHaveBeenCalled();
    });
  });

  it("hiển thị thông báo tiếng Việt khi API trả lỗi 403 Forbidden", async () => {
    const onStatusUpdated = vi.fn();
    vi.spyOn(appService, "updateHrApplicationStatus").mockRejectedValue(
      new ApiRequestError("FORBIDDEN", "Forbidden access", 403),
    );

    render(
      <ApplicationDecisionPanel
        jobId={101}
        applicationId={501}
        currentStatus="PENDING"
        isResumeReviewed={true}
        onStatusUpdated={onStatusUpdated}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Từ chối hồ sơ/i }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /Xác nhận quyết định/i }));

    await waitFor(() => {
      expect(within(dialog).getByText("Bạn không có quyền cập nhật trạng thái đơn ứng tuyển này.")).toBeInTheDocument();
      expect(onStatusUpdated).not.toHaveBeenCalled();
    });
  });

  it("hiển thị banner đã chấp nhận và khóa thao tác khi status là ACCEPTED", () => {
    const onStatusUpdated = vi.fn();
    render(
      <ApplicationDecisionPanel
        jobId={101}
        applicationId={501}
        currentStatus="ACCEPTED"
        isResumeReviewed={true}
        onStatusUpdated={onStatusUpdated}
      />,
    );

    expect(screen.getByText(/Đơn ứng tuyển đã được chấp nhận/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Chấp nhận hồ sơ/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Từ chối hồ sơ/i })).not.toBeInTheDocument();
  });

  it("hiển thị banner đã từ chối và khóa thao tác khi status là REJECTED", () => {
    const onStatusUpdated = vi.fn();
    render(
      <ApplicationDecisionPanel
        jobId={101}
        applicationId={501}
        currentStatus="REJECTED"
        isResumeReviewed={true}
        onStatusUpdated={onStatusUpdated}
      />,
    );

    expect(screen.getByText(/Đơn ứng tuyển đã bị từ chối/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Chấp nhận hồ sơ/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Từ chối hồ sơ/i })).not.toBeInTheDocument();
  });
});
