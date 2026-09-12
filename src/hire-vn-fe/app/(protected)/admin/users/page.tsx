"use client";

import React, { useState, useEffect } from "react";
import { RoleGuard } from "@/components/auth/role-guard";
import { LoadingState, ErrorState, EmptyState } from "@/components/ui/status-display";
import { Button } from "@/components/ui/button";
import { AdminUserTable } from "@/components/admin/admin-user-table";
import { CreateStaffModal } from "@/components/admin/create-staff-modal";
import { getAdminUsers } from "@/services/admin-service";
import { AdminUserResponse } from "@/types/admin";
import { ApiRequestError } from "@/services/api";
import { UserPlus, RotateCw, AlertCircle } from "lucide-react";

const PAGE_SIZE = 10;

function mapToVietnameseError(err: unknown): string {
  if (err instanceof ApiRequestError) {
    if (err.status === 401) {
      return "Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.";
    }
    if (err.status === 403) {
      return "Bạn không có quyền quản trị để thực hiện thao tác này.";
    }
    if (err.status === 404) {
      return "Không tìm thấy dữ liệu trên hệ thống.";
    }
    if (err.status >= 500) {
      return "Máy chủ gặp sự cố khi xử lý dữ liệu. Vui lòng thử lại sau.";
    }
    return "Không thể tải danh sách người dùng. Vui lòng thử lại.";
  }
  return "Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.";
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserResponse[]>([]);
  const [currentPage, setCurrentPage] = useState(1); // 1-based UI
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  useEffect(() => {
    let isSubscribed = true;
    const controller = new AbortController();

    getAdminUsers(currentPage - 1, PAGE_SIZE, controller.signal)
      .then((response) => {
        if (!isSubscribed) return;
        setUsers(response.data || []);
        setTotalCount(response.total);
        setTotalPages(Math.max(1, Math.ceil(response.total / PAGE_SIZE)));
        setError(null);
        setIsLoading(false);
      })
      .catch((err) => {
        if (!isSubscribed) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (err instanceof Error && err.name === "AbortError") return;

        setError(mapToVietnameseError(err));
        setIsLoading(false);
      });

    return () => {
      isSubscribed = false;
      controller.abort();
    };
  }, [currentPage, refreshTrigger]);

  const handleRefresh = () => {
    setIsLoading(true);
    setError(null);
    setRefreshTrigger((prev) => prev + 1);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages || newPage === currentPage || isLoading) return;
    setIsLoading(true);
    setError(null);
    setCurrentPage(newPage);
  };

  const handleCreateSuccess = () => {
    setIsCreateModalOpen(false);
    setIsLoading(true);
    setError(null);
    if (currentPage === 1) {
      setRefreshTrigger((prev) => prev + 1);
    } else {
      setCurrentPage(1);
    }
  };

  return (
    <RoleGuard allowedRoles={["ADMIN"]}>
      <div className="flex flex-col">
        <main className="px-6 py-6 space-y-6">
          {/* Header section */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#E5E3DC] pb-5">
            <div className="space-y-1">
              <h1 className="font-serif text-2xl font-bold tracking-normal text-[#1B1B1B]">Quản trị Người dùng</h1>
              <p className="text-xs text-[#6B6B6B]">
                Quản lý danh sách tài khoản hệ thống và cấp tài khoản nhân sự HR / Giám khảo phỏng vấn
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleRefresh}
                disabled={isLoading}
                className="gap-1.5 text-xs text-[#3A3A3A]"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Làm mới
              </Button>

              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => setIsCreateModalOpen(true)}
                className="gap-1.5 bg-[#B23A2F] hover:bg-[#963127] text-white border-none text-xs"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Tạo tài khoản nhân sự
              </Button>
            </div>
          </div>

          {/* Error Banner when data is present */}
          {error && users.length > 0 && (
            <div
              role="alert"
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[4px] border border-[#8C2E24]/30 bg-[#FDF3F2] p-4 text-xs text-[#8C2E24]"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-[#8C2E24]" />
                <span>{error}</span>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleRefresh}
                disabled={isLoading}
                className="shrink-0 border-[#8C2E24]/30 text-[#8C2E24] hover:bg-[#FBE8E6] text-xs h-7 px-3"
              >
                Thử lại
              </Button>
            </div>
          )}

          {/* Body states */}
          {isLoading && users.length === 0 && (
            <div className="py-12">
              <LoadingState message="Đang tải danh sách người dùng..." />
            </div>
          )}

          {error && users.length === 0 && (
            <div className="py-8">
              <ErrorState title="Không thể tải danh sách người dùng" message={error} onRetry={handleRefresh} />
            </div>
          )}

          {!isLoading && !error && users.length === 0 && (
            <EmptyState
              title="Chưa có người dùng nào"
              description="Hệ thống chưa có tài khoản người dùng nào được ghi nhận."
            />
          )}

          {users.length > 0 && (
            <AdminUserTable
              users={users}
              currentPage={currentPage}
              totalPages={totalPages}
              totalCount={totalCount}
              onPageChange={handlePageChange}
              isLoading={isLoading}
            />
          )}

          {/* Create Staff Modal */}
          <CreateStaffModal
            isOpen={isCreateModalOpen}
            onClose={() => setIsCreateModalOpen(false)}
            onSuccess={handleCreateSuccess}
          />
        </main>
      </div>
    </RoleGuard>
  );
}
