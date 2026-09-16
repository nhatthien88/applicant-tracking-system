import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AdminUserTable } from "../admin-user-table";
import { AdminUserResponse } from "@/types/admin";

describe("components/admin/admin-user-table", () => {
  const mockUsers: AdminUserResponse[] = [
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
      email: "hr.staff@hirevn.com",
      fullName: "Trần Văn HR",
      role: "HR",
      active: true,
      createdAt: "2026-09-02T09:30:00Z",
    },
    {
      id: 3,
      email: "interviewer@hirevn.com",
      fullName: "Lê Giám Khảo",
      role: "INTERVIEWER",
      active: false,
      createdAt: "2026-09-03T10:15:00Z",
    },
    {
      id: 4,
      email: "candidate@gmail.com",
      fullName: null,
      role: "CANDIDATE",
      active: true,
      createdAt: "2026-09-04T11:45:00Z",
    },
  ];

  it("render đúng các cột dữ liệu và thông tin người dùng", () => {
    const onPageChange = vi.fn();
    render(
      <AdminUserTable users={mockUsers} currentPage={1} totalPages={1} totalCount={4} onPageChange={onPageChange} />,
    );

    expect(screen.getByText("#1")).toBeInTheDocument();
    expect(screen.getByText("Hệ thống Quản trị")).toBeInTheDocument();
    expect(screen.getByText("admin@hirevn.com")).toBeInTheDocument();
    expect(screen.getByText("Trần Văn HR")).toBeInTheDocument();
    expect(screen.getByText("hr.staff@hirevn.com")).toBeInTheDocument();
  });

  it("hiển thị '—' khi fullName là null hoặc rỗng", () => {
    const onPageChange = vi.fn();
    render(
      <AdminUserTable users={mockUsers} currentPage={1} totalPages={1} totalCount={4} onPageChange={onPageChange} />,
    );

    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("hiển thị đúng badge vai trò cho ADMIN, HR, INTERVIEWER, CANDIDATE", () => {
    const onPageChange = vi.fn();
    render(
      <AdminUserTable users={mockUsers} currentPage={1} totalPages={1} totalCount={4} onPageChange={onPageChange} />,
    );

    expect(screen.getByText("Quản trị viên")).toBeInTheDocument();
    expect(screen.getByText("Nhân sự (HR)")).toBeInTheDocument();
    expect(screen.getByText("Giám khảo")).toBeInTheDocument();
    expect(screen.getByText("Ứng viên")).toBeInTheDocument();
  });

  it("hiển thị đúng badge trạng thái Hoạt động (active=true) và Bị khóa (active=false)", () => {
    const onPageChange = vi.fn();
    render(
      <AdminUserTable users={mockUsers} currentPage={1} totalPages={1} totalCount={4} onPageChange={onPageChange} />,
    );

    const activeBadges = screen.getAllByText("Hoạt động");
    expect(activeBadges.length).toBe(3);
    expect(screen.getByText("Bị khóa")).toBeInTheDocument();
  });

  it("hiển thị phân trang và kích hoạt onPageChange khi bấm Trang tiếp/Trang trước", () => {
    const onPageChange = vi.fn();
    render(
      <AdminUserTable users={mockUsers} currentPage={1} totalPages={3} totalCount={25} onPageChange={onPageChange} />,
    );

    expect(screen.getByText("Trang 1 / 3 (25 người dùng)")).toBeInTheDocument();

    const prevBtn = screen.getByRole("button", { name: "Trang trước" });
    const nextBtn = screen.getByRole("button", { name: "Trang tiếp" });

    expect(prevBtn).toBeDisabled();
    expect(nextBtn).not.toBeDisabled();

    fireEvent.click(nextBtn);
    expect(onPageChange).toHaveBeenCalledWith(2);
  });
});
