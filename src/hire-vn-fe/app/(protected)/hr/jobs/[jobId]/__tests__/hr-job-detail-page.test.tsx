import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import HrJobDetailPage from "../page";
import * as authContext from "@/context/auth-context";
import * as jobService from "@/services/job-service";
import { JobResponse } from "@/types/job";
import { ApiRequestError } from "@/services/api";
import { createMockSession } from "@/test/test-utils";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/hr/jobs/101",
}));

describe("app/hr/jobs/[jobId]/page.tsx", () => {
  const mockJob: JobResponse = {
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

  beforeEach(() => {
    vi.restoreAllMocks();
    mockPush.mockReset();

    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ userId: 5, role: "HR", accessToken: "dummy" }),
      role: "HR",
      token: "dummy",
      userId: 5,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });
  });

  it("hiển thị chi tiết tin tuyển dụng khi fetch thành công", async () => {
    vi.spyOn(jobService, "getHrJobById").mockResolvedValue(mockJob);

    render(<HrJobDetailPage params={Promise.resolve({ jobId: "101" })} />);

    expect(await screen.findByText("Senior Java Backend Engineer")).toBeInTheDocument();
    expect(screen.getByText("#101")).toBeInTheDocument();
    expect(screen.getByText("Đang tuyển")).toBeInTheDocument();
    expect(screen.getByText("Hà Nội")).toBeInTheDocument();
    expect(screen.getByText("Phát triển hệ thống microservices")).toBeInTheDocument();
    expect(screen.getByText("3+ năm kinh nghiệm Java")).toBeInTheDocument();
    expect(screen.getByText("Lương thưởng cạnh tranh")).toBeInTheDocument();

    // Xác nhận không còn hiển thị Phiên bản và tiêu đề vòng đời trên thông tin đầu trang
    expect(screen.queryByText(/Phiên bản:/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Chuyển đổi vòng đời tin tuyển dụng/i)).not.toBeInTheDocument();

    // Nút chỉnh sửa hiển thị cho tin OPEN
    expect(screen.getByRole("button", { name: /Chỉnh sửa tin/i })).toBeInTheDocument();
  });

  it("không hiển thị nút 'Chỉnh sửa tin' khi tin tuyển dụng ở trạng thái CLOSED", async () => {
    const closedJob: JobResponse = {
      ...mockJob,
      jobStatus: "CLOSED",
    };
    vi.spyOn(jobService, "getHrJobById").mockResolvedValue(closedJob);

    render(<HrJobDetailPage params={Promise.resolve({ jobId: "101" })} />);

    expect(await screen.findByText("Senior Java Backend Engineer")).toBeInTheDocument();
    expect(screen.getByText("Đã đóng")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Chỉnh sửa tin/i })).not.toBeInTheDocument();
    expect(
      screen.getByText("Tin tuyển dụng này đã đóng. Không thể chỉnh sửa hoặc chuyển trạng thái."),
    ).toBeInTheDocument();
  });

  it("cho phép mở form chỉnh sửa, cập nhật thành công và cập nhật version", async () => {
    vi.spyOn(jobService, "getHrJobById").mockResolvedValue(mockJob);
    const updateSpy = vi.spyOn(jobService, "updateHrJob").mockResolvedValue({
      ...mockJob,
      title: "Lead Java Architect",
      version: 2,
    });

    render(<HrJobDetailPage params={Promise.resolve({ jobId: "101" })} />);

    const editBtn = await screen.findByRole("button", { name: /Chỉnh sửa tin/i });
    fireEvent.click(editBtn);

    expect(screen.getByText("Chỉnh sửa tin tuyển dụng #101")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Tiêu đề công việc/i), {
      target: { value: "Lead Java Architect" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Cập nhật tin tuyển dụng/i }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(101, {
        title: "Lead Java Architect",
        location: "Hà Nội",
        deadline: "2026-12-31",
        description: "Phát triển hệ thống microservices",
        requirements: "3+ năm kinh nghiệm Java",
        benefits: "Lương thưởng cạnh tranh",
        version: 1,
      });
    });

    expect(await screen.findByText("Lead Java Architect")).toBeInTheDocument();
  });

  it("cho phép chuyển đổi trạng thái vòng đời tin tuyển dụng", async () => {
    vi.spyOn(jobService, "getHrJobById").mockResolvedValue(mockJob);
    const statusSpy = vi.spyOn(jobService, "updateHrJobStatus").mockResolvedValue({
      ...mockJob,
      jobStatus: "PAUSED",
      version: 2,
    });

    render(<HrJobDetailPage params={Promise.resolve({ jobId: "101" })} />);

    const pauseBtn = await screen.findByRole("button", { name: /Tạm dừng nhận đơn/i });
    fireEvent.click(pauseBtn);

    const confirmBtn = screen.getByRole("button", { name: /Xác nhận chuyển/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledWith(101, {
        status: "PAUSED",
        version: 1,
      });
    });

    expect(await screen.findByText("Tạm dừng")).toBeInTheDocument();
  });

  it("không nháy dữ liệu cũ và reset loading khi chuyển đổi giữa 2 jobId", async () => {
    const mockJob101: JobResponse = {
      ...mockJob,
      id: 101,
      title: "Việc làm số 101",
    };

    let resolve102: (val: JobResponse) => void;
    const pending102Promise = new Promise<JobResponse>((resolve) => {
      resolve102 = resolve;
    });

    const getSpy = vi.spyOn(jobService, "getHrJobById");
    getSpy.mockImplementation((id) => {
      if (id === 101) return Promise.resolve(mockJob101);
      if (id === 102) return pending102Promise;
      return Promise.reject(new Error("Not found"));
    });

    const { rerender } = render(<HrJobDetailPage params={Promise.resolve({ jobId: "101" })} />);

    // Đợi 101 load xong
    expect(await screen.findByText("Việc làm số 101")).toBeInTheDocument();

    // Chuyển sang 102 (đang pending)
    await act(async () => {
      rerender(<HrJobDetailPage params={Promise.resolve({ jobId: "102" })} />);
    });

    // 101 biến mất ngay, loading state hiển thị
    expect(screen.queryByText("Việc làm số 101")).not.toBeInTheDocument();
    expect(screen.getByText("Đang tải thông tin chi tiết tin tuyển dụng...")).toBeInTheDocument();

    // 102 resolve
    const mockJob102: JobResponse = {
      ...mockJob,
      id: 102,
      title: "Việc làm số 102",
    };

    await act(async () => {
      resolve102!(mockJob102);
    });

    // 102 hiển thị
    expect(await screen.findByText("Việc làm số 102")).toBeInTheDocument();
    expect(screen.getByText("#102")).toBeInTheDocument();
  });

  it("hiển thị 404 và không gọi API khi jobId là chuỗi không hợp lệ hoặc số không dương", async () => {
    const getSpy = vi.spyOn(jobService, "getHrJobById");

    const { unmount } = render(<HrJobDetailPage params={Promise.resolve({ jobId: "101abc" })} />);
    expect(await screen.findByText("Không tìm thấy tin tuyển dụng")).toBeInTheDocument();
    expect(getSpy).not.toHaveBeenCalled();

    unmount();

    render(<HrJobDetailPage params={Promise.resolve({ jobId: "-5" })} />);
    expect(await screen.findByText("Không tìm thấy tin tuyển dụng")).toBeInTheDocument();
    expect(getSpy).not.toHaveBeenCalled();
  });

  it("hiển thị 404 và không gọi API khi jobId vượt quá Number.MAX_SAFE_INTEGER", async () => {
    const getSpy = vi.spyOn(jobService, "getHrJobById");

    const giantId = "99999999999999999999999";
    render(<HrJobDetailPage params={Promise.resolve({ jobId: giantId })} />);

    expect(await screen.findByText("Không tìm thấy tin tuyển dụng")).toBeInTheDocument();
    expect(getSpy).not.toHaveBeenCalled();
  });

  it("xử lý an toàn và không hiển thị phần quyền lợi khi benefits là null", async () => {
    const nullBenefitsJob: JobResponse = {
      ...mockJob,
      benefits: null,
    };
    vi.spyOn(jobService, "getHrJobById").mockResolvedValue(nullBenefitsJob);

    render(<HrJobDetailPage params={Promise.resolve({ jobId: "101" })} />);

    expect(await screen.findByText("Senior Java Backend Engineer")).toBeInTheDocument();
    expect(screen.queryByText("Quyền lợi & Chế độ đãi ngộ")).not.toBeInTheDocument();
  });

  it("hiển thị 403 Forbidden khi người dùng không có quyền quản lý tin tuyển dụng này", async () => {
    vi.spyOn(jobService, "getHrJobById").mockRejectedValue(new ApiRequestError("FORBIDDEN", "Access denied", 403));

    render(<HrJobDetailPage params={Promise.resolve({ jobId: "101" })} />);

    expect(await screen.findByText("Không có quyền truy cập")).toBeInTheDocument();
    expect(screen.getByText("Bạn không có quyền quản lý hoặc xem chi tiết tin tuyển dụng này.")).toBeInTheDocument();
  });
});
