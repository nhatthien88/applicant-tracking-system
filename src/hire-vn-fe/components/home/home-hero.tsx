import Link from "next/link";
import { ResumePreviewPanel } from "@/components/home/resume-preview-panel";

export function HomeHero() {
  return (
    <section className="mx-auto grid min-h-screen max-w-7xl items-center gap-12 px-6 pt-32 lg:grid-cols-[0.9fr_1.1fr]">
      <div>
        <p className="inline-flex rounded-full border border-[var(--border)] bg-white/80 px-4 py-2 text-sm font-semibold text-[var(--brand)]">
          ATS tích hợp trích xuất CV
        </p>

        <h1 className="mt-8 max-w-3xl text-5xl font-black leading-[1.03] tracking-tight text-[var(--foreground)] sm:text-7xl">
          Tuyển dụng rõ ràng hơn. Xử lý CV nhanh hơn.
        </h1>

        <p className="mt-6 max-w-2xl text-lg leading-8 text-[var(--muted)]">
          HireVN giúp nhà tuyển dụng quản lý tin tuyển dụng, tiếp nhận CV và rà soát dữ liệu
          trích xuất trước khi đưa hồ sơ vào quy trình sàng lọc.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/candidate/jobs"
            className="rounded-2xl bg-[var(--brand)] px-6 py-4 text-sm font-bold text-white shadow-xl shadow-indigo-900/15 transition hover:bg-[var(--brand-dark)]"
          >
            Xem tin tuyển dụng
          </Link>
          <Link
            href="/hr/jobs"
            className="rounded-2xl border border-[var(--border)] bg-white/80 px-6 py-4 text-sm font-bold text-[var(--foreground)] transition hover:bg-white"
          >
            Quản lý tuyển dụng
          </Link>
        </div>
      </div>

      <ResumePreviewPanel />
    </section>
  );
}