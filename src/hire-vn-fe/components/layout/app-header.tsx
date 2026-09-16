"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { Button } from "@/components/ui/button";
import { LogOut, Menu, X } from "lucide-react";

export function AppHeader() {
  const { isAuthenticated, role, logout, session } = useAuth();
  const pathname = usePathname();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);

  const getNavLinks = () => {
    if (!isAuthenticated || !role) {
      return [
        { href: "/jobs", label: "Việc làm" },
        { href: "/hr/jobs", label: "Dành cho Nhà tuyển dụng" },
      ];
    }

    switch (role) {
      case "CANDIDATE":
        return [
          { href: "/jobs", label: "Việc làm" },
          { href: "/candidate/resumes", label: "CV của tôi" },
          { href: "/candidate/applications", label: "Đơn ứng tuyển" },
          { href: "/candidate/profile", label: "Hồ sơ cá nhân" },
        ];
      case "HR":
        return [{ href: "/hr/jobs", label: "Tin tuyển dụng" }];
      case "ADMIN":
        return [{ href: "/admin/users", label: "Quản trị người dùng" }];
      default:
        return [{ href: "/jobs", label: "Việc làm" }];
    }
  };

  const getBrandInfo = () => {
    if (role === "HR") {
      return { title: "HireVN Tuyển dụng", badge: "HR", href: "/hr/jobs" };
    }
    if (role === "ADMIN") {
      return { title: "HireVN Quản trị", badge: "Admin", href: "/admin/users" };
    }
    return { title: "HireVN", badge: "H", href: "/" };
  };

  const brand = getBrandInfo();
  const navLinks = getNavLinks();

  const closeMobileNav = () => {
    setIsMobileNavOpen(false);
    mobileMenuButtonRef.current?.focus();
  };

  useEffect(() => {
    if (!isMobileNavOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMobileNavOpen(false);
        mobileMenuButtonRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMobileNavOpen]);

  return (
    <header className="sticky top-0 z-50 border-b border-[#E5E3DC] bg-[#FFFFFF]">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand & Main Nav */}
        <div className="flex items-center gap-8">
          <Link
            href={brand.href}
            className="flex items-center gap-2.5 transition focus:outline-none focus:ring-1 focus:ring-[#B23A2F]"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#B23A2F] text-xs font-bold text-white tracking-wider">
              {brand.badge.length > 2 ? brand.badge.slice(0, 2) : brand.badge}
            </span>
            <span className="font-serif text-base font-bold tracking-normal text-[#1B1B1B]">{brand.title}</span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex" aria-label="Điều hướng chính">
            {navLinks.map((link) => {
              const isActive = pathname === link.href || (link.href !== "/" && pathname.startsWith(`${link.href}/`));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-xs font-medium transition-colors ${
                    isActive
                      ? "text-[#B23A2F] font-semibold border-b-2 border-[#B23A2F] pb-0.5"
                      : "text-[#6B6B6B] hover:text-[#1B1B1B]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User / Auth actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            ref={mobileMenuButtonRef}
            type="button"
            onClick={() => setIsMobileNavOpen((open) => !open)}
            aria-expanded={isMobileNavOpen}
            aria-controls="primary-mobile-navigation"
            aria-label={isMobileNavOpen ? "Đóng menu điều hướng" : "Mở menu điều hướng"}
            className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-[#E5E3DC] text-[#3A3A3A] transition-colors hover:bg-[#F7F6F2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B23A2F] md:hidden"
          >
            {isMobileNavOpen ? (
              <X className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
          {isAuthenticated ? (
            <div className="flex items-center gap-2 sm:gap-3">
              {session?.email && (
                <span
                  className="hidden text-xs text-[#6B6B6B] sm:inline-block max-w-[150px] md:max-w-[200px] lg:max-w-[260px] truncate"
                  title={session.email}
                >
                  {session.email}
                </span>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={logout}
                className="shrink-0 gap-1.5 text-xs text-[#3A3A3A]"
              >
                <LogOut className="h-3 w-3" />
                Đăng xuất
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost" size="sm" className="text-xs">
                  Đăng nhập
                </Button>
              </Link>
              <Link href="/register">
                <Button variant="primary" size="sm" className="text-xs">
                  Đăng ký
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>

      {isMobileNavOpen && (
        <nav
          id="primary-mobile-navigation"
          className="border-t border-[#E5E3DC] bg-white md:hidden"
          aria-label="Điều hướng chính trên điện thoại"
        >
          <div className="mx-auto flex max-w-7xl flex-col px-4 py-2 sm:px-6">
            {navLinks.map((link) => {
              const isActive = pathname === link.href || (link.href !== "/" && pathname.startsWith(`${link.href}/`));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={closeMobileNav}
                  aria-current={isActive ? "page" : undefined}
                  className={`rounded-[4px] px-3 py-2.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B23A2F] ${
                    isActive ? "bg-[#F7ECEB] text-[#B23A2F]" : "text-[#3A3A3A] hover:bg-[#F7F6F2]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            {isAuthenticated && session?.email && (
              <div
                className="mt-2 border-t border-[#E5E3DC] px-3 pt-2 pb-1 text-xs text-[#6B6B6B] sm:hidden truncate"
                title={session.email}
              >
                {session.email}
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
