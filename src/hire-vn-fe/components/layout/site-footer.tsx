import Link from "next/link";

const footerColumns = [
  {
    id: "product",
    title: "Sản phẩm",
    links: [
      { id: "jobs", label: "Việc làm", href: "/candidate/jobs" },
      { id: "employer", label: "Nhà tuyển dụng", href: "/hr/jobs" },
      { id: "workflow", label: "Quy trình", href: "#workflow" },
    ],
  },
  {
    id: "account",
    title: "Tài khoản",
    links: [
      { id: "login", label: "Đăng nhập", href: "/login" },
      { id: "register", label: "Đăng ký", href: "/register" },
    ],
  },
  {
    id: "contact",
    title: "Liên hệ",
    links: [
        { id: "facebook", label: "Facebook", href: "https://www.facebook.com/nhat.thien888" },
        { id: "email", label: "Email", href: "mailto:thienday01012000@gmail.com" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mx-auto max-w-7xl px-6 py-12">
      <div className="border-t border-[var(--border)] pt-10">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand)] text-sm font-black text-white">
                H
              </span>
              <span className="text-lg font-black text-[var(--foreground)]">
                HireVN
              </span>
            </Link>

            <p className="mt-4 max-w-md text-base leading-7 text-[var(--muted)]">
              Hệ thống quản lý tuyển dụng ATS tích hợp trích xuất CV, hỗ trợ nhà tuyển dụng tiếp nhận và rà soát hồ sơ ứng viên.
            </p>
          </div>

          <div className="grid gap-8 sm:grid-cols-3">
            {footerColumns.map((column) => (
              <div key={column.id}>
                <h2 className="text-sm font-bold uppercase tracking-[0.18em] text-[var(--foreground)]">
                  {column.title}
                </h2>
                <div className="mt-4 grid gap-3">
                  {column.links.map((link) => (
                    <Link
                      key={link.id}
                      href={link.href}
                      className="text-sm font-medium text-[var(--muted)] transition hover:text-[var(--brand)]"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-[var(--border)] pt-6 text-sm text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>2026 HireVN. Đồ án ngành hệ thống tuyển dụng.</p>
          <p>Next.js · Spring Boot · PostgreSQL</p>
        </div>
      </div>
    </footer>
  );
}