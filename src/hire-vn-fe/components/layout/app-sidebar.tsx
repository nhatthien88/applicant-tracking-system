"use client";

import React, { useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useAuth } from "@/context/auth-context";
import { Briefcase, Users, LogOut, Menu, X } from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
}

function getNavItems(role: string | null): NavItem[] {
  switch (role) {
    case "HR":
      return [
        {
          href: "/hr/jobs",
          label: "Tin tuyển dụng",
          icon: <Briefcase className="h-4 w-4" strokeWidth={1.5} />,
        },
      ];
    case "ADMIN":
      return [
        {
          href: "/admin/users",
          label: "Quản lý người dùng",
          icon: <Users className="h-4 w-4" strokeWidth={1.5} />,
        },
      ];
    case "INTERVIEWER":
      return [
        {
          href: "/jobs",
          label: "Việc làm",
          icon: <Briefcase className="h-4 w-4" strokeWidth={1.5} />,
        },
      ];
    default:
      return [];
  }
}

function getRoleLabel(role: string | null): string {
  switch (role) {
    case "CANDIDATE":
      return "Ứng viên";
    case "HR":
      return "Nhà tuyển dụng";
    case "ADMIN":
      return "Quản trị viên";
    case "INTERVIEWER":
      return "Giám khảo";
    default:
      return "";
  }
}

interface SidebarContentProps {
  navItems: NavItem[];
  pathname: string;
  role: string | null;
  email: string | undefined;
  onLogout: () => void;
  onNavClick?: () => void;
}

function SidebarContent({ navItems, pathname, role, email, onLogout, onNavClick }: SidebarContentProps) {
  const isActive = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(href + "/"));

  return (
    <div className="flex h-full flex-col">
      {/* Brand / Logo */}
      <div className="border-b border-[#E5E3DC] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-[#B23A2F] text-xs font-bold text-white">
            H
          </span>
          <div>
            <span className="block font-serif text-sm font-bold tracking-normal text-[#1B1B1B]">HireVN</span>
            {role && <span className="block text-[10px] text-[#6B6B6B] leading-tight">{getRoleLabel(role)}</span>}
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5" aria-label="Điều hướng chính">
        {navItems.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavClick}
              className={`group flex items-center gap-3 rounded-[4px] px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B23A2F] ${
                active
                  ? "bg-[#F7ECEB] text-[#B23A2F] border-l-2 border-[#B23A2F] pl-[10px]"
                  : "text-[#3A3A3A] hover:bg-[#F7F6F2] hover:text-[#1B1B1B] border-l-2 border-transparent pl-[10px]"
              }`}
              aria-current={active ? "page" : undefined}
            >
              <span className={active ? "text-[#B23A2F]" : "text-[#6B6B6B] group-hover:text-[#3A3A3A]"}>
                {item.icon}
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* User footer */}
      <div className="border-t border-[#E5E3DC] px-4 py-3">
        {email && (
          <p className="mb-2 truncate text-[11px] text-[#6B6B6B]" title={email}>
            {email}
          </p>
        )}
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-2 rounded-[4px] px-2 py-2 text-xs font-medium text-[#6B6B6B] transition-colors hover:bg-[#F7F6F2] hover:text-[#1B1B1B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B23A2F]"
        >
          <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
          Đăng xuất
        </button>
      </div>
    </div>
  );
}

// ─── Mobile sidebar with focus trap ───────────────────────────────────────────

interface MobileSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  navItems: NavItem[];
  pathname: string;
  role: string | null;
  email: string | undefined;
  onLogout: () => void;
}

function MobileSidebar({ isOpen, onClose, navItems, pathname, role, email, onLogout }: MobileSidebarProps) {
  const sidebarRef = useRef<HTMLDivElement>(null);

  // Body scroll lock
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Escape key + focus trap + timer cleanup
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      // Focus trap
      if (e.key === "Tab" && sidebarRef.current) {
        const focusable = sidebarRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last?.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first?.focus();
          }
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    // Focus first item when opened
    const timer = setTimeout(() => {
      const firstFocusable = sidebarRef.current?.querySelector<HTMLElement>("a[href], button:not([disabled])");
      firstFocusable?.focus();
    }, 50);

    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 z-40 bg-black/40" onClick={onClose} aria-hidden="true" />
      {/* Sidebar panel with id="mobile-sidebar" matching aria-controls */}
      <div
        id="mobile-sidebar"
        ref={sidebarRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menu điều hướng"
        className="fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg"
      >
        <div className="absolute right-3 top-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng menu"
            className="flex h-8 w-8 items-center justify-center rounded-[4px] text-[#6B6B6B] hover:bg-[#F7F6F2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B23A2F]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <SidebarContent
          navItems={navItems}
          pathname={pathname}
          role={role}
          email={email}
          onLogout={onLogout}
          onNavClick={onClose}
        />
      </div>
    </>
  );
}

// ─── Main AppSidebar export ────────────────────────────────────────────────────

export function AppSidebar() {
  const { role, logout, session } = useAuth();
  const pathname = usePathname();
  const navItems = getNavItems(role);
  const email = session?.email;
  const hamburgerButtonRef = useRef<HTMLButtonElement>(null);

  // openedAtPathname: the pathname when user opened the sidebar.
  // isMobileOpen is derived: true only when pathname hasn't changed since open.
  const [openedAtPathname, setOpenedAtPathname] = React.useState<string | null>(null);
  const isMobileOpen = openedAtPathname === pathname;

  const handleClose = useCallback(() => {
    setOpenedAtPathname(null);
    hamburgerButtonRef.current?.focus();
  }, []);

  const handleLogout = useCallback(() => {
    logout();
  }, [logout]);

  if (role === "CANDIDATE") {
    return null;
  }

  return (
    <>
      {/* Desktop sidebar — hidden on mobile */}
      <aside className="hidden w-60 shrink-0 border-r border-[#E5E3DC] bg-white lg:block sticky top-0 h-screen overflow-y-auto">
        <SidebarContent navItems={navItems} pathname={pathname} role={role} email={email} onLogout={handleLogout} />
      </aside>

      {/* Mobile: hamburger button — shown in page header area */}
      <button
        ref={hamburgerButtonRef}
        type="button"
        onClick={() => setOpenedAtPathname(pathname)}
        aria-expanded={isMobileOpen}
        aria-controls="mobile-sidebar"
        aria-label="Mở menu điều hướng"
        className="fixed left-4 top-3.5 z-30 flex h-9 w-9 items-center justify-center rounded-[4px] border border-[#E5E3DC] bg-white text-[#3A3A3A] shadow-sm lg:hidden"
      >
        <Menu className="h-4 w-4" strokeWidth={1.5} />
      </button>

      {/* Mobile sidebar */}
      <MobileSidebar
        isOpen={isMobileOpen}
        onClose={handleClose}
        navItems={navItems}
        pathname={pathname}
        role={role}
        email={email}
        onLogout={handleLogout}
      />
    </>
  );
}
