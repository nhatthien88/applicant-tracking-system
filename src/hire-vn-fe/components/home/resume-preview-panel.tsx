const extractedFields = [
  { id: "candidate", label: "Ứng viên", value: "Nguyễn Minh Anh" },
  { id: "position", label: "Vị trí phù hợp", value: "Frontend Developer" },
  { id: "skills", label: "Kỹ năng chính", value: "React, TypeScript, REST API" },
];

export function ResumePreviewPanel() {
  return (
    <aside className="rounded-3xl border border-[var(--border)] bg-white/75 p-4 shadow-2xl shadow-slate-900/10 backdrop-blur-xl">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex items-center gap-2 border-b border-[var(--border)] pb-4">
          <span className="h-3 w-3 rounded-full bg-red-400" />
          <span className="h-3 w-3 rounded-full bg-amber-400" />
          <span className="h-3 w-3 rounded-full bg-emerald-500" />
          <p className="ml-3 text-sm font-medium text-[var(--muted)]">
            CV review workspace
          </p>
        </div>

        <div className="mt-6 rounded-2xl bg-[var(--brand)] p-5 text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
            Trích xuất CV
          </p>
          <h2 className="mt-2 text-xl font-bold">NguyenMinhAnh_CV.pdf</h2>
          <p className="mt-3 text-sm leading-6 text-white/75">
            Dữ liệu đã được hệ thống nhận diện và đang chờ nhà tuyển dụng rà soát.
          </p>
        </div>

        <div className="mt-5 space-y-3">
          {extractedFields.map((field) => (
            <div
              key={field.id}
              className="rounded-2xl border border-[var(--border)] bg-slate-50/80 p-4"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                {field.label}
              </p>
              <p className="mt-2 text-sm font-semibold text-[var(--foreground)]">
                {field.value}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[var(--accent-soft)] p-4">
            <p className="text-2xl font-black text-[var(--accent)]">86%</p>
            <p className="mt-1 text-xs font-medium text-[var(--muted)]">
              Mức phù hợp JD
            </p>
          </div>
          <div className="rounded-2xl bg-[var(--brand-soft)] p-4">
            <p className="text-2xl font-black text-[var(--brand)]">3</p>
            <p className="mt-1 text-xs font-medium text-[var(--muted)]">
              Trường cần rà soát
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}