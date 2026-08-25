import Link from "next/link";

const navigationItems = [
  { id: "jobs", label: "Việc làm", href: "/candidate/jobs" },
  { id: "hr", label: "Nhà tuyển dụng", href: "/hr/jobs" },
  { id: "workflow", label: "Quy trình", href: "#workflow" },
  { id: "login", label: "Đăng nhập", href: "/login" },
];

export function HomeHeader() {
  return (
    <header className="fixed inset-x-0 top-4 z-50 px-4">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between rounded-2xl border border-[var(--border)] bg-white/85 px-4 shadow-xl shadow-slate-900/5 backdrop-blur-xl">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-white px-3 py-2"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--brand)] text-sm font-black text-white">
            H
          </span>
          <span className="text-base font-semibold text-[var(--foreground)]">HireVN</span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium text-[var(--muted)] md:flex">
          {navigationItems.map((item) => (
            <Link key={item.id} href={item.href} className="transition hover:text-[var(--foreground)]">
              {item.label}
            </Link>
          ))}
        </nav>

        <Link
          href="/register"
          className="rounded-xl bg-[var(--brand)] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-900/15 transition hover:bg-[var(--brand-dark)]"
        >
          Bắt đầu
        </Link>
      </div>
    </header>
  );
}