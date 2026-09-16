const workflowSteps = [
  {
    step: "1",
    title: "Khởi tạo tin tuyển dụng",
    description: "Thiết lập vị trí công việc, yêu cầu kỹ năng, kinh nghiệm và thời hạn tiếp nhận hồ sơ.",
  },
  {
    step: "2",
    title: "Tiếp nhận và bóc tách CV",
    description: "Ứng viên nộp CV dạng PDF. Hệ thống phân tích văn bản và cấu trúc hóa các trường dữ liệu.",
  },
  {
    step: "3",
    title: "Rà soát dữ liệu đối chiếu",
    description: "HR trực tiếp kiểm tra và xác nhận độ chuẩn xác của thông tin bóc tách so với bản CV gốc.",
  },
  {
    step: "4",
    title: "Đánh giá và ra quyết định",
    description: "Tính toán mức độ phù hợp ngữ nghĩa với JD và ghi nhận lịch sử quyết định tuyển dụng.",
  },
];

export function WorkflowSection() {
  return (
    <section id="workflow" className="border-t border-[#E5E3DC] bg-[#F7F6F2] py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="border-b border-[#E5E3DC] pb-4">
          <h2 className="font-serif text-xl font-bold tracking-normal text-[#1B1B1B] sm:text-2xl">
            Trình tự xử lý hồ sơ tuyển dụng
          </h2>
          <p className="mt-1 text-xs text-[#6B6B6B]">
            Quy trình bốn giai đoạn khép kín và có sự giám sát của hội đồng nhân sự
          </p>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-[#E5E3DC]">
          {workflowSteps.map((step, idx) => (
            <div key={step.step} className={idx > 0 ? "lg:pl-6" : ""}>
              <span className="font-serif text-xs font-bold text-[#B23A2F]">Giai đoạn 0{step.step}</span>
              <h3 className="mt-2 font-serif text-sm font-bold text-[#1B1B1B]">{step.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#3A3A3A]">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
