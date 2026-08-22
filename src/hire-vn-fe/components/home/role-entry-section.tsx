import Link from "next/link";

const roleEntries = [
  {
    id: "candidate",
    title: "Dành cho ứng viên",
    description: "Tìm kiếm việc làm, xem chi tiết tin tuyển dụng và nộp CV vào vị trí phù hợp.",
    href: "/candidate/jobs",
    action: "Tìm việc",
    highlights: ["Xem việc đang mở", "Nộp CV trực tuyến", "Theo dõi hồ sơ ứng tuyển"],
  },
  {
    id: "employer",
    title: "Dành cho nhà tuyển dụng",
    description: "Quản lý tin tuyển dụng, tiếp nhận CV và rà soát dữ liệu trích xuất từ hồ sơ.",
    href: "/hr/jobs",
    action: "Quản lý tuyển dụng",
    highlights: ["Đăng tin tuyển dụng", "Quản lý danh sách CV", "Rà soát dữ liệu ứng viên"],
  },
];

export function RoleEntrySection() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-24">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--brand)]">
          Bắt đầu theo vai trò
        </p>
        <h2 className="mt-4 text-4xl font-black tracking-tight text-[var(--foreground)] sm:text-5xl">
          Một hệ thống cho cả ứng viên và nhà tuyển dụng.
        </h2>
        <p className="mt-5 text-lg leading-8 text-[var(--muted)]">
          HireVN tách rõ luồng sử dụng để mỗi nhóm người dùng đi thẳng vào công việc cần làm.
        </p>
      </div>

      <div className="mt-10 grid gap-5 lg:grid-cols-2">
        {roleEntries.map((entry) => (
          <article
            key={entry.id}
            className="rounded-3xl border border-[var(--border)] bg-white/80 p-6 shadow-xl shadow-slate-900/5 backdrop-blur"
          >
            <h3 className="text-2xl font-black text-[var(--foreground)]">
              {entry.title}
            </h3>
            <p className="mt-3 text-base leading-7 text-[var(--muted)]">
              {entry.description}
            </p>

            <ul className="mt-6 space-y-3">
              {entry.highlights.map((highlight) => (
                <li
                  key={highlight}
                  className="flex items-center gap-3 text-sm font-medium text-[var(--foreground)]"
                >
                  <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                  {highlight}
                </li>
              ))}
            </ul>

            <Link
              href={entry.href}
              className="mt-8 inline-flex rounded-2xl bg-[var(--foreground)] px-5 py-3 text-sm font-bold text-white transition hover:bg-[var(--brand)]"
            >
              {entry.action}
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}