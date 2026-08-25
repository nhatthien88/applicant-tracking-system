const reviewItems = [
  {
    id: "extracted-data",
    title: "Dữ liệu trích xuất",
    description: "Tên ứng viên, kỹ năng, kinh nghiệm và học vấn được đưa về dạng dễ kiểm tra.",
  },
  {
    id: "human-review",
    title: "HR rà soát",
    description: "Nhà tuyển dụng xác nhận lại thông tin quan trọng trước khi lưu vào hồ sơ ứng viên.",
  },
  {
    id: "screening-ready",
    title: "Sẵn sàng sàng lọc",
    description: "Hồ sơ sau khi được kiểm tra có thể dùng để đánh giá mức độ phù hợp với JD.",
  },
];

export function ResumeReviewSection() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-24">
      <div className="rounded-3xl bg-[var(--dark)] px-6 py-12 text-white shadow-2xl shadow-slate-900/20 sm:px-10 lg:px-12">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-300">
              Rà soát CV
            </p>
            <h2 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">
              AI hỗ trợ trích xuất. HR vẫn là người quyết định.
            </h2>
            <p className="mt-5 text-lg leading-8 text-slate-300">
              HireVN không tự động thay nhà tuyển dụng ra quyết định. Dữ liệu từ CV cần được kiểm tra trước khi dùng trong quy trình tuyển dụng.
            </p>
          </div>

          <div className="grid gap-4">
            {reviewItems.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-white/10 bg-white/8 p-5"
              >
                <h3 className="text-xl font-black text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-base leading-7 text-slate-300">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}