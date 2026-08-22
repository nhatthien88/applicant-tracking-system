const workflowSteps = [
  {
    id: "publish-job",
    step: "01",
    title: "Đăng tin tuyển dụng",
    description: "Nhà tuyển dụng tạo vị trí, mô tả công việc, yêu cầu kỹ năng và trạng thái tuyển dụng.",
  },
  {
    id: "receive-resume",
    step: "02",
    title: "Tiếp nhận CV",
    description: "Ứng viên chọn tin tuyển dụng phù hợp và gửi hồ sơ trực tiếp trên hệ thống.",
  },
  {
    id: "parse-resume",
    step: "03",
    title: "Trích xuất thông tin",
    description: "Hệ thống đọc CV và gợi ý các thông tin quan trọng như kỹ năng, kinh nghiệm, học vấn.",
  },
  {
    id: "review-candidate",
    step: "04",
    title: "Rà soát và sàng lọc",
    description: "HR kiểm tra dữ liệu đã trích xuất trước khi dùng để đánh giá mức độ phù hợp.",
  },
];

export function WorkflowSection() {
  return (
    <section id="workflow" className="mx-auto max-w-7xl px-6 py-24">
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--brand)]">
            Quy trình tuyển dụng
          </p>
          <h2 className="mt-4 text-4xl font-black tracking-tight text-[var(--foreground)] sm:text-5xl">
            Từ tin tuyển dụng đến hồ sơ đã được rà soát.
          </h2>
          <p className="mt-5 text-lg leading-8 text-[var(--muted)]">
            HireVN giữ quy trình tuyển dụng rõ ràng, giúp HR không bỏ sót hồ sơ và không dùng dữ liệu CV khi chưa kiểm tra.
          </p>
        </div>

        <div className="grid gap-4">
          {workflowSteps.map((step) => (
            <article
              key={step.id}
              className="grid gap-4 rounded-3xl border border-[var(--border)] bg-white/80 p-5 shadow-xl shadow-slate-900/5 backdrop-blur sm:grid-cols-[72px_1fr]"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-sm font-black text-[var(--brand)]">
                {step.step}
              </div>
              <div>
                <h3 className="text-xl font-black text-[var(--foreground)]">
                  {step.title}
                </h3>
                <p className="mt-2 text-base leading-7 text-[var(--muted)]">
                  {step.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}