"use client";

import React, { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Role, VALID_ROLES } from "@/types/auth";
import { useAuth } from "@/context/auth-context";
import { createLoginRedirectUrl } from "@/lib/auth-redirect";
import Link from "next/link";
import { ShieldAlert, Loader2 } from "lucide-react";
import { getButtonClassName } from "@/components/ui/button";

interface RoleGuardProps {
  children: React.ReactNode;
  allowedRoles?: Role[];
}

export function RoleGuard({ children, allowedRoles }: RoleGuardProps) {
  const { isAuthenticated, role, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const isRoleValid = !!role && VALID_ROLES.includes(role);

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !isRoleValid)) {
      const targetUrl = pathname ? createLoginRedirectUrl(pathname) : "/login";
      router.push(targetUrl);
    }
  }, [isLoading, isAuthenticated, isRoleValid, pathname, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-6 w-6 animate-spin text-[#B23A2F]" />
        <p className="text-xs font-medium text-[#6B6B6B]">Đang kiểm tra quyền truy cập...</p>
      </div>
    );
  }

  if (!isAuthenticated || !isRoleValid || !role) {
    return null;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return (
      <div className="mx-auto my-16 max-w-md rounded-[4px] border border-[#EFCBC8] bg-[#F8EDED]/60 p-8 text-center">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-[4px] bg-[#F8EDED] text-[#8C2E24]">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <h2 className="mt-4 font-serif text-base font-bold text-[#8C2E24]">Không có quyền truy cập</h2>
        <p className="mt-2 text-xs leading-relaxed text-[#8C2E24]/80">
          Tài khoản của bạn với vai trò <span className="font-semibold">{role}</span> không có quyền xem trang này.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Link href="/" className={getButtonClassName({ variant: "secondary", size: "sm" })}>
            Về trang chủ
          </Link>
          {role === "CANDIDATE" && (
            <Link href="/jobs" className={getButtonClassName({ variant: "primary", size: "sm" })}>
              Xem việc làm
            </Link>
          )}
          {role === "HR" && (
            <Link href="/hr/jobs" className={getButtonClassName({ variant: "primary", size: "sm" })}>
              Tin tuyển dụng của tôi
            </Link>
          )}
          {role === "ADMIN" && (
            <Link href="/admin/users" className={getButtonClassName({ variant: "primary", size: "sm" })}>
              Quản trị người dùng
            </Link>
          )}
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
