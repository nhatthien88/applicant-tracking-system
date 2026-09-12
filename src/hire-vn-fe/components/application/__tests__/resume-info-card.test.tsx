import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { ResumeInfoCard } from "../resume-info-card";
import * as appService from "@/services/application-service";
import { ApiRequestError } from "@/services/api";
import { ApplicationResumeSummary } from "@/types/application";

describe("components/application/resume-info-card", () => {
  const mockResume: ApplicationResumeSummary = {
    id: 301,
    fileName: "CV_NguyenVanA.pdf",
    parsingStatus: "SUCCESS",
  };

  const defaultProps = {
    resume: mockResume,
    jobId: 101,
    applicationId: 501,
  };

  let originalCreateObjectURL: typeof URL.createObjectURL;
  let originalRevokeObjectURL: typeof URL.revokeObjectURL;
  let originalOpen: typeof window.open;

  beforeEach(() => {
    vi.restoreAllMocks();
    originalCreateObjectURL = URL.createObjectURL;
    originalRevokeObjectURL = URL.revokeObjectURL;
    originalOpen = window.open;

    URL.createObjectURL = vi.fn().mockReturnValue("blob:http://localhost:3000/mock-uuid");
    URL.revokeObjectURL = vi.fn();
    window.open = vi.fn().mockReturnValue({ closed: false } as Window);
  });

  afterEach(() => {
    vi.useRealTimers();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    window.open = originalOpen;
  });

  it("render thông tin tệp CV và nút 'Xem CV' với aria-label chứa tên CV", () => {
    render(<ResumeInfoCard {...defaultProps} />);

    expect(screen.getByText("Tệp hồ sơ CV đính kèm")).toBeInTheDocument();
    expect(screen.getByText("CV_NguyenVanA.pdf")).toBeInTheDocument();
    expect(screen.getByText("Mã tệp: #301")).toBeInTheDocument();
    expect(screen.getByText("Đã trích xuất")).toBeInTheDocument();

    const viewButton = screen.getByRole("button", { name: "Xem CV CV_NguyenVanA.pdf" });
    expect(viewButton).toBeInTheDocument();
    expect(viewButton).not.toBeDisabled();
    expect(viewButton).toHaveTextContent("Xem CV");
  });

  it("khi bấm 'Xem CV', hiển thị 'Đang mở CV...', disable nút và mở tab mới thành công", async () => {
    const mockBlob = new Blob(["%PDF-1.4 mock pdf"], { type: "application/pdf" });
    let resolvePromise!: (val: Blob) => void;
    const pendingPromise = new Promise<Blob>((resolve) => {
      resolvePromise = resolve;
    });

    const getPdfSpy = vi.spyOn(appService, "getApplicationResumePdf").mockReturnValue(pendingPromise);

    render(<ResumeInfoCard {...defaultProps} />);

    const viewButton = screen.getByRole("button", { name: "Xem CV CV_NguyenVanA.pdf" });
    fireEvent.click(viewButton);

    // Trạng thái đang tải: nút bị disable và đổi text
    expect(viewButton).toBeDisabled();
    expect(viewButton).toHaveTextContent("Đang mở CV...");
    expect(getPdfSpy).toHaveBeenCalledWith(101, 501);

    // Resolve request
    resolvePromise(mockBlob);

    await waitFor(() => {
      expect(URL.createObjectURL).toHaveBeenCalledWith(mockBlob);
      expect(window.open).toHaveBeenCalledWith("blob:http://localhost:3000/mock-uuid", "_blank", "noopener,noreferrer");
      // Nút trở lại trạng thái sẵn sàng
      expect(viewButton).not.toBeDisabled();
      expect(viewButton).toHaveTextContent("Xem CV");
    });
  });

  it("thu hồi Object URL an toàn sau khi đã mở tab", async () => {
    vi.useFakeTimers();
    const mockBlob = new Blob(["%PDF-1.4 mock pdf"], { type: "application/pdf" });
    vi.spyOn(appService, "getApplicationResumePdf").mockResolvedValue(mockBlob);

    render(<ResumeInfoCard {...defaultProps} />);

    const viewButton = screen.getByRole("button", { name: "Xem CV CV_NguyenVanA.pdf" });
    await act(async () => {
      fireEvent.click(viewButton);
      await vi.advanceTimersByTimeAsync(1);
    });

    expect(URL.createObjectURL).toHaveBeenCalledWith(mockBlob);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();

    // Sau 60 giây, revokeObjectURL được gọi
    vi.advanceTimersByTime(60000);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:http://localhost:3000/mock-uuid");
  });

  it("hiển thị cảnh báo thân thiện khi trình duyệt chặn cửa sổ popup", async () => {
    const mockBlob = new Blob(["%PDF-1.4 mock pdf"], { type: "application/pdf" });
    vi.spyOn(appService, "getApplicationResumePdf").mockResolvedValue(mockBlob);
    window.open = vi.fn().mockReturnValue(null); // Bị popup blocker chặn

    render(<ResumeInfoCard {...defaultProps} />);

    const viewButton = screen.getByRole("button", { name: "Xem CV CV_NguyenVanA.pdf" });
    fireEvent.click(viewButton);

    await waitFor(() => {
      expect(
        screen.getByText("Trình duyệt đã chặn cửa sổ bật lên. Vui lòng cho phép popup để xem tệp CV."),
      ).toBeInTheDocument();
      expect(viewButton).not.toBeDisabled();
    });
  });

  it("hiển thị thông báo lỗi khi API trả 403 Forbidden", async () => {
    vi.spyOn(appService, "getApplicationResumePdf").mockRejectedValue(
      new ApiRequestError("FORBIDDEN", "Forbidden", 403),
    );

    render(<ResumeInfoCard {...defaultProps} />);

    const viewButton = screen.getByRole("button", { name: "Xem CV CV_NguyenVanA.pdf" });
    fireEvent.click(viewButton);

    await waitFor(() => {
      expect(screen.getByText("Bạn không có quyền xem tệp CV của ứng viên này.")).toBeInTheDocument();
      expect(viewButton).not.toBeDisabled();
      expect(viewButton).toHaveTextContent("Xem CV");
    });
  });

  it("hiển thị thông báo lỗi khi API trả 404 Not Found", async () => {
    vi.spyOn(appService, "getApplicationResumePdf").mockRejectedValue(
      new ApiRequestError("NOT_FOUND", "Not Found", 404),
    );

    render(<ResumeInfoCard {...defaultProps} />);

    const viewButton = screen.getByRole("button", { name: "Xem CV CV_NguyenVanA.pdf" });
    fireEvent.click(viewButton);

    await waitFor(() => {
      expect(screen.getByText("Không tìm thấy tệp CV của đơn ứng tuyển này.")).toBeInTheDocument();
      expect(viewButton).not.toBeDisabled();
      expect(viewButton).toHaveTextContent("Xem CV");
    });
  });

  it("hiển thị thông báo lỗi khi gặp sự cố mạng mà không làm crash trang", async () => {
    vi.spyOn(appService, "getApplicationResumePdf").mockRejectedValue(
      new ApiRequestError("NETWORK_ERROR", "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng.", 0),
    );

    render(<ResumeInfoCard {...defaultProps} />);

    const viewButton = screen.getByRole("button", { name: "Xem CV CV_NguyenVanA.pdf" });
    fireEvent.click(viewButton);

    await waitFor(() => {
      expect(
        screen.getByText("Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng."),
      ).toBeInTheDocument();
      expect(viewButton).not.toBeDisabled();
      expect(viewButton).toHaveTextContent("Xem CV");
    });
  });
});
