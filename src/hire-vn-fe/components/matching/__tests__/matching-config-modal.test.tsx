import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MatchingConfigModal } from "../matching-config-modal";
import * as matchingService from "@/services/matching-service";
import { ApiRequestError } from "@/services/api";
import { MatchingConfigResponse } from "@/types/matching";

describe("components/matching/matching-config-modal.tsx", () => {
  const mockConfig: MatchingConfigResponse = {
    version: 1,
    skillsWeight: 50,
    experienceWeight: 30,
    educationWeight: 20,
    strongThreshold: 80,
    potentialThreshold: 60,
  };

  const defaultProps = {
    isOpen: true,
    config: mockConfig,
    jobId: 101,
    onClose: vi.fn(),
    onSuccess: vi.fn(),
    onReload: vi.fn(),
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("không render khi isOpen = false", () => {
    const { container } = render(<MatchingConfigModal {...defaultProps} isOpen={false} />);
    expect(container.firstChild).toBeNull();
  });

  it("hiển thị các trường dữ liệu khởi tạo từ config", () => {
    render(<MatchingConfigModal {...defaultProps} />);

    expect(screen.getByRole("heading", { name: "Cấu hình trọng số Matching" })).toBeInTheDocument();
    expect(screen.getByLabelText("Kỹ năng (%)")).toHaveValue(50);
    expect(screen.getByLabelText("Kinh nghiệm (%)")).toHaveValue(30);
    expect(screen.getByLabelText("Học vấn (%)")).toHaveValue(20);
    expect(screen.getByLabelText("Ngưỡng khớp mạnh (≥ %)")).toHaveValue(80);
    expect(screen.getByLabelText("Ngưỡng tiềm năng (≥ %)")).toHaveValue(60);
    expect(screen.getByText("Tổng: 100%")).toBeInTheDocument();
  });

  it("cảnh báo và vô hiệu hóa nút submit khi tổng trọng số khác 100%", () => {
    render(<MatchingConfigModal {...defaultProps} />);

    const skillsInput = screen.getByLabelText("Kỹ năng (%)");
    fireEvent.change(skillsInput, { target: { value: "60" } }); // Tổng = 60 + 30 + 20 = 110

    expect(screen.getByText(/Tổng: 110% \(Thừa 10%\)/)).toBeInTheDocument();
    const submitBtn = screen.getByRole("button", { name: "Lưu cấu hình" });
    expect(submitBtn).toBeDisabled();
  });

  it("cảnh báo khi ngưỡng khớp mạnh nhỏ hơn ngưỡng tiềm năng", () => {
    render(<MatchingConfigModal {...defaultProps} />);

    const strongInput = screen.getByLabelText("Ngưỡng khớp mạnh (≥ %)");
    fireEvent.change(strongInput, { target: { value: "50" } }); // 50 < 60

    expect(screen.getByText("Ngưỡng khớp mạnh phải lớn hơn hoặc bằng ngưỡng tiềm năng.")).toBeInTheDocument();
    const submitBtn = screen.getByRole("button", { name: "Lưu cấu hình" });
    expect(submitBtn).toBeDisabled();
  });

  it("gọi updateMatchingConfig và onSuccess khi submit hợp lệ", async () => {
    const updateSpy = vi.spyOn(matchingService, "updateMatchingConfig").mockResolvedValue({
      ...mockConfig,
      skillsWeight: 60,
      experienceWeight: 20,
      educationWeight: 20,
      version: 2,
    });

    render(<MatchingConfigModal {...defaultProps} />);

    // Thay đổi trọng số: 60 + 20 + 20 = 100
    fireEvent.change(screen.getByLabelText("Kỹ năng (%)"), { target: { value: "60" } });
    fireEvent.change(screen.getByLabelText("Kinh nghiệm (%)"), { target: { value: "20" } });

    const submitBtn = screen.getByRole("button", { name: "Lưu cấu hình" });
    expect(submitBtn).toBeEnabled();
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(101, {
        version: 1,
        skillsWeight: 60,
        experienceWeight: 20,
        educationWeight: 20,
        strongThreshold: 80,
        potentialThreshold: 60,
      });
      expect(defaultProps.onSuccess).toHaveBeenCalledWith(expect.objectContaining({ version: 2 }));
      expect(defaultProps.onClose).toHaveBeenCalled();
    });
  });

  it("xử lý lỗi 409 Conflict và hiển thị nút Tải lại dữ liệu mới nhất", async () => {
    vi.spyOn(matchingService, "updateMatchingConfig").mockRejectedValue(
      new ApiRequestError("CONFLICT", "Optimistic lock error", 409),
    );

    render(<MatchingConfigModal {...defaultProps} />);

    const submitBtn = screen.getByRole("button", { name: "Lưu cấu hình" });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(
        screen.getByText("Dữ liệu cấu hình đã được cập nhật ở nơi khác. Vui lòng tải lại trước khi lưu."),
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Tải lại dữ liệu mới nhất" })).toBeInTheDocument();
    });

    // Bấm tải lại
    fireEvent.click(screen.getByRole("button", { name: "Tải lại dữ liệu mới nhất" }));
    expect(defaultProps.onReload).toHaveBeenCalled();
  });

  it("hiển thị lỗi khi thao tác Tải lại dữ liệu mới nhất thất bại và giữ lại nút tải lại", async () => {
    vi.spyOn(matchingService, "updateMatchingConfig").mockRejectedValue(
      new ApiRequestError("CONFLICT", "Optimistic lock error", 409),
    );

    const onReloadMock = vi
      .fn()
      .mockRejectedValue(new ApiRequestError("SERVER_ERROR", "Không thể kết nối máy chủ", 500));

    render(<MatchingConfigModal {...defaultProps} onReload={onReloadMock} />);

    // Trigger 409
    fireEvent.click(screen.getByRole("button", { name: "Lưu cấu hình" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Tải lại dữ liệu mới nhất" })).toBeInTheDocument();
    });

    // Bấm tải lại và thất bại
    fireEvent.click(screen.getByRole("button", { name: "Tải lại dữ liệu mới nhất" }));

    await waitFor(() => {
      expect(screen.getByText("Không thể kết nối máy chủ")).toBeInTheDocument();
      // Nút tải lại vẫn hiển thị để HR thử lại
      expect(screen.getByRole("button", { name: "Tải lại dữ liệu mới nhất" })).toBeInTheDocument();
    });
  });

  it("cập nhật form và version mới khi prop config thay đổi sau khi tải lại thành công", () => {
    const { rerender } = render(<MatchingConfigModal {...defaultProps} />);

    expect(screen.getByLabelText("Kỹ năng (%)")).toHaveValue(50);
    expect(screen.getByLabelText("Kinh nghiệm (%)")).toHaveValue(30);

    const freshConfig: MatchingConfigResponse = {
      version: 2,
      skillsWeight: 70,
      experienceWeight: 20,
      educationWeight: 10,
      strongThreshold: 85,
      potentialThreshold: 65,
    };

    rerender(<MatchingConfigModal {...defaultProps} config={freshConfig} />);

    expect(screen.getByLabelText("Kỹ năng (%)")).toHaveValue(70);
    expect(screen.getByLabelText("Kinh nghiệm (%)")).toHaveValue(20);
    expect(screen.getByLabelText("Học vấn (%)")).toHaveValue(10);
    expect(screen.getByLabelText("Ngưỡng khớp mạnh (≥ %)")).toHaveValue(85);
    expect(screen.getByLabelText("Ngưỡng tiềm năng (≥ %)")).toHaveValue(65);
    expect(screen.queryByText(/Dữ liệu cấu hình đã được cập nhật/)).not.toBeInTheDocument();
  });
});
