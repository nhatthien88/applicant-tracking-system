import React from "react";
import { AdminUserResponse } from "@/types/admin";
import { Role } from "@/types/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/date-utils";
import { User, Mail, Calendar, ChevronLeft, ChevronRight } from "lucide-react";

interface AdminUserTableProps {
  users: AdminUserResponse[];
  currentPage: number; // 1-based
  totalPages: number;
  totalCount: number;
  onPageChange: (newPage: number) => void;
  isLoading?: boolean;
}

export function AdminUserTable({
  users,
  currentPage,
  totalPages,
  totalCount,
  onPageChange,
  isLoading = false,
}: AdminUserTableProps) {
  const getRoleBadge = (role: Role) => {
    switch (role) {
      case "ADMIN":
        return (
          <Badge variant="neutral" className="bg-[#1B1B1B] text-white border-[#1B1B1B]">
            Quản trị viên
          </Badge>
        );
      case "HR":
        return (
          <Badge variant="neutral" className="bg-[#FAF4EB] text-[#A8752E] border-[#EEDCC3]">
            Nhân sự (HR)
          </Badge>
        );
      case "INTERVIEWER":
        return (
          <Badge variant="neutral" className="bg-[#EDF3EE] text-[#3F6B4A] border-[#D5E3D8]">
            Giám khảo
          </Badge>
        );
      case "CANDIDATE":
        return <Badge variant="neutral">Ứng viên</Badge>;
      default:
        return <Badge variant="neutral">{role}</Badge>;
    }
  };

  const getStatusBadge = (active: boolean) => {
    if (active) {
      return <Badge variant="success">Hoạt động</Badge>;
    }
    return <Badge variant="error">Bị khóa</Badge>;
  };

  return (
    <div className="overflow-hidden rounded-[4px] border border-[#E5E3DC] bg-[#FFFFFF] shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-[#3A3A3A]">
          <thead className="border-b-2 border-[#E5E3DC] bg-[#FAF9F6]">
            <tr>
              <th
                scope="col"
                className="px-4 py-3 sm:px-6 text-[10px] font-semibold uppercase tracking-wider text-[#6B6B6B]"
              >
                Mã &amp; Họ tên
              </th>
              <th scope="col" className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#6B6B6B]">
                Email
              </th>
              <th scope="col" className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#6B6B6B]">
                Vai trò
              </th>
              <th scope="col" className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#6B6B6B]">
                Trạng thái
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-right sm:px-6 text-[10px] font-semibold uppercase tracking-wider text-[#6B6B6B]"
              >
                Ngày tạo
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0EEEA]">
            {users.map((user) => {
              const displayName = user.fullName?.trim() || "—";

              return (
                <tr key={user.id} className="hover:bg-[#FAF9F6] transition-colors duration-150">
                  <td className="px-4 py-3.5 sm:px-6 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-[#6B6B6B]">#{user.id}</span>
                      <span className="font-medium text-[#1B1B1B] flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-[#6B6B6B]" />
                        {displayName}
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-1.5 text-[#3A3A3A]">
                      <Mail className="h-3.5 w-3.5 text-[#6B6B6B] shrink-0" />
                      <span>{user.email}</span>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">{getRoleBadge(user.role)}</td>

                  <td className="px-4 py-3.5 whitespace-nowrap">{getStatusBadge(user.active)}</td>

                  <td className="px-4 py-3.5 text-right whitespace-nowrap text-[#6B6B6B] sm:px-6">
                    <div className="inline-flex items-center gap-1 text-[11px]">
                      <Calendar className="h-3 w-3" />
                      <span>{formatDateTime(user.createdAt)}</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-[#E5E3DC] px-4 py-3 sm:px-6 text-xs">
          <span className="text-[11px] text-[#6B6B6B]">
            Trang {currentPage} / {totalPages} ({totalCount} người dùng)
          </span>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1 || isLoading}
              className="h-7 px-2 text-xs"
              aria-label="Trang trước"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= totalPages || isLoading}
              className="h-7 px-2 text-xs"
              aria-label="Trang tiếp"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
