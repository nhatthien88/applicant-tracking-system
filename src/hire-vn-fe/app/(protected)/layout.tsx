import { AppSidebar } from "@/components/layout/app-sidebar";
import { RoleGuard } from "@/components/auth/role-guard";

/**
 * Layout cho các khu vực vận hành nội bộ (HR, Admin, Interviewer).
 * Candidate dùng navigation ngang riêng tại app/(candidate)/layout.tsx.
 * Bọc bởi RoleGuard (không truyền allowedRoles) để bảo vệ toàn bộ shell:
 * - Tránh FOUC / flash sidebar khi chưa đăng nhập.
 * - Loading hiển thị trạng thái tải thống nhất.
 * - Thẻ bọc nội dung dùng <div>, để các trang con giữ đúng 1 thẻ <main> duy nhất.
 */
export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard>
      <div className="flex min-h-[100dvh]">
        <AppSidebar />
        {/* Content area — khoảng trống trên mobile để tránh che bởi nút hamburger */}
        <div className="flex-1 min-w-0 pt-14 lg:pt-0">{children}</div>
      </div>
    </RoleGuard>
  );
}
