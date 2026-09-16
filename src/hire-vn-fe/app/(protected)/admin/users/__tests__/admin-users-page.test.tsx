import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import AdminUsersPage from "../page";
import * as adminService from "@/services/admin-service";
import * as authContext from "@/context/auth-context";
import { AdminUserResponse } from "@/types/admin";
import { ApiRequestError } from "@/services/api";
import { createMockSession } from "@/test/test-utils";

const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/admin/users",
}));

describe("app/admin/users/page.tsx", () => {
  const mockAdminUsers: AdminUserResponse[] = [
    {
      id: 1,
      email: "admin@hirevn.com",
      fullName: "Hệ thống Quản trị",
      role: "ADMIN",
      active: true,
      createdAt: "2026-09-01T08:00:00Z",
    },
    {
      id: 2,
      email: "hr.nguyen@hirevn.com",
      fullName: "Nguyễn Văn HR",
      role: "HR",
      active: true,
      createdAt: "2026-09-02T09:00:00Z",
    },
  ];

  beforeEach(() => {
    vi.restoreAllMocks();
    mockPush.mockReset();

    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ userId: 1, role: "ADMIN", accessToken: "valid-admin-token" }),
      role: "ADMIN",
      token: "valid-admin-token",
      userId: 1,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });
  });

  it("chặn quyền và hiển thị từ chối truy cập nếu vai trò không phải ADMIN", async () => {
    vi.spyOn(authContext, "useAuth").mockReturnValue({
      session: createMockSession({ userId: 5, role: "HR", accessToken: "hr-token" }),
      role: "HR",
      token: "hr-token",
      userId: 5,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    render(<AdminUsersPage />);

    expect(screen.getByText("Không có quyền truy cập")).toBeInTheDocument();
    expect(screen.getByText(/không có quyền xem trang này/i)).toBeInTheDocument();
  });

  it("tải và hiển thị danh sách người dùng khi fetch thành công", async () => {
    vi.spyOn(adminService, "getAdminUsers").mockResolvedValue({
      data: mockAdminUsers,
      page: 1,
      pageSize: 10,
      total: 2,
    });

    render(<AdminUsersPage />);

    expect(await screen.findByText("Quản trị Người dùng")).toBeInTheDocument();
    expect(screen.getByText("admin@hirevn.com")).toBeInTheDocument();
    expect(screen.getByText("hr.nguyen@hirevn.com")).toBeInTheDocument();
    expect(screen.getByText("Nguyễn Văn HR")).toBeInTheDocument();
  });

  it("hiển thị EmptyState khi chưa có người dùng nào", async () => {
    vi.spyOn(adminService, "getAdminUsers").mockResolvedValue({
      data: [],
      page: 1,
      pageSize: 10,
      total: 0,
    });

    render(<AdminUsersPage />);

    expect(await screen.findByText("Chưa có người dùng nào")).toBeInTheDocument();
  });

  it("hiển thị ErrorState khi API gặp lỗi lần đầu và hỗ trợ bấm Thử lại", async () => {
    vi.spyOn(adminService, "getAdminUsers")
      .mockRejectedValueOnce(new ApiRequestError("SERVER_ERROR", "Internal server crash", 500))
      .mockResolvedValueOnce({
        data: mockAdminUsers,
        page: 1,
        pageSize: 10,
        total: 2,
      });

    render(<AdminUsersPage />);

    expect(await screen.findByText("Máy chủ gặp sự cố khi xử lý dữ liệu. Vui lòng thử lại sau.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }));

    expect(await screen.findByText("admin@hirevn.com")).toBeInTheDocument();
  });

  it("hiển thị banner thông báo lỗi và nút Thử lại khi đã có dữ liệu nhưng reload thất bại", async () => {
    const getSpy = vi
      .spyOn(adminService, "getAdminUsers")
      .mockResolvedValueOnce({
        data: mockAdminUsers,
        page: 1,
        pageSize: 10,
        total: 2,
      })
      .mockRejectedValueOnce(new ApiRequestError("INTERNAL_ERROR", "Database failure", 500))
      .mockResolvedValueOnce({
        data: mockAdminUsers,
        page: 1,
        pageSize: 10,
        total: 2,
      });

    render(<AdminUsersPage />);

    // Lần đầu tải thành công
    expect(await screen.findByText("admin@hirevn.com")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    // Bấm Làm mới bị lỗi
    fireEvent.click(screen.getByRole("button", { name: /Làm mới/i }));

    // Banner lỗi xuất hiện nhưng bảng dữ liệu cũ vẫn giữ cho người dùng tham khảo
    const alertBanner = await screen.findByRole("alert");
    expect(alertBanner).toBeInTheDocument();
    expect(
      within(alertBanner).getByText("Máy chủ gặp sự cố khi xử lý dữ liệu. Vui lòng thử lại sau."),
    ).toBeInTheDocument();
    expect(screen.getByText("admin@hirevn.com")).toBeInTheDocument();

    // Bấm Thử lại trong banner
    const retryBtn = within(alertBanner).getByRole("button", { name: /Thử lại/i });
    fireEvent.click(retryBtn);

    // Dữ liệu tải lại thành công và banner lỗi biến mất
    await waitFor(() => {
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
    expect(screen.getByText("admin@hirevn.com")).toBeInTheDocument();
    expect(getSpy).toHaveBeenCalledTimes(3);
  });

  it("mở modal tạo nhân sự, tạo thành công tài khoản HR, đóng modal và tải lại trang 1", async () => {
    vi.spyOn(adminService, "getAdminUsers").mockResolvedValue({
      data: mockAdminUsers,
      page: 1,
      pageSize: 10,
      total: 2,
    });

    const createSpy = vi.spyOn(adminService, "createStaffUser").mockResolvedValue({
      id: 3,
      email: "hr.moi@hirevn.com",
      fullName: "Lê Văn HR Mới",
      role: "HR",
      active: true,
      createdAt: "2026-09-07T14:00:00Z",
    });

    render(<AdminUsersPage />);

    expect(await screen.findByText("Quản trị Người dùng")).toBeInTheDocument();

    // Bấm Tạo tài khoản nhân sự
    fireEvent.click(screen.getByRole("button", { name: /Tạo tài khoản nhân sự/i }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();

    // Điền form
    fireEvent.change(within(dialog).getByLabelText(/Họ và tên/i), { target: { value: "Lê Văn HR Mới" } });
    fireEvent.change(within(dialog).getByLabelText(/Địa chỉ Email/i), { target: { value: "hr.moi@hirevn.com" } });
    fireEvent.change(within(dialog).getByLabelText(/Mật khẩu khởi tạo/i), { target: { value: "Password123" } });
    fireEvent.change(within(dialog).getByLabelText(/Vai trò nhân sự/i), { target: { value: "HR" } });

    // Submit
    fireEvent.click(within(dialog).getByRole("button", { name: /Tạo tài khoản/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith({
        fullName: "Lê Văn HR Mới",
        email: "hr.moi@hirevn.com",
        password: "Password123",
        role: "HR",
      });
      // Modal đóng lại
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      // getAdminUsers được gọi lại với page 0
      expect(adminService.getAdminUsers).toHaveBeenCalledWith(0, 10, expect.any(AbortSignal));
    });
  });

  it("bấm nút Làm mới kích hoạt tải lại danh sách người dùng", async () => {
    const getSpy = vi.spyOn(adminService, "getAdminUsers").mockResolvedValue({
      data: mockAdminUsers,
      page: 1,
      pageSize: 10,
      total: 2,
    });

    render(<AdminUsersPage />);

    expect(await screen.findByText("admin@hirevn.com")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Làm mới/i }));

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledTimes(2);
    });
  });
});
