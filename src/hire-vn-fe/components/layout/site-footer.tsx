import Link from "next/link";

const footerColumns = [
  {
    id: "product",
    title: "Sản phẩm",
    links: [
      { id: "jobs", label: "Việc làm", href: "/jobs" },
      { id: "employer", label: "Nhà tuyển dụng", href: "/hr/jobs" },
      { id: "workflow", label: "Quy trình", href: "/#workflow" },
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
    <footer className="border-t border-[#E5E3DC] bg-[#FFFFFF] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <Link href="/" className="inline-flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-[2px] bg-[#B23A2F] text-xs font-bold text-white">
                H
              </span>
              <span className="font-serif text-sm font-bold text-[#1B1B1B]">HireVN</span>
            </Link>

            <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#6B6B6B]">
              Hệ thống quản lý tuyển dụng ATS hỗ trợ bóc tách hồ sơ CV, rà soát dữ liệu và xếp hạng ứng viên minh bạch
              theo quy chuẩn Việt Nam.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {footerColumns.map((column) => (
              <div key={column.id}>
                <h3 className="font-serif text-xs font-bold text-[#1B1B1B]">{column.title}</h3>
                <div className="mt-3 grid gap-1.5">
                  {column.links.map((link) => (
                    <Link
                      key={link.id}
                      href={link.href}
                      className="text-xs text-[#6B6B6B] transition hover:text-[#B23A2F] hover:underline"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-[#E5E3DC] pt-6 text-xs text-[#6B6B6B] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 HireVN. Đồ án ngành hệ thống quản trị tuyển dụng ATS.</p>
          <p>Next.js 16 · Spring Boot 4 · PostgreSQL</p>
        </div>
      </div>
    </footer>
  );
}
