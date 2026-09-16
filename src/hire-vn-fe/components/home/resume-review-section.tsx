const reviewPrinciples = [
  {
    title: "Minh bạch nguồn gốc trích xuất",
    description:
      "Mỗi kỹ năng hoặc kinh nghiệm do hệ thống bóc tách đều lưu giữ đoạn trích dẫn đối chiếu từ CV gốc để HR dễ dàng kiểm tra.",
  },
  {
    title: "Quyền hạn kiểm chứng thuộc về con người",
    description:
      "Nhà tuyển dụng có toàn quyền chỉnh sửa, xác nhận hoặc hủy bỏ các trường thông tin trước khi chuyển sang bước tính điểm matching.",
  },
  {
    title: "Tuyệt đối không tự động từ chối",
    description:
      "Hệ thống không bao giờ tự động loại trừ ứng viên; kết quả gợi ý chỉ đóng vai trò tham khảo cho hội đồng nhân sự.",
  },
];

export function ResumeReviewSection() {
  return (
    <section className="border-t border-[#E5E3DC] bg-[#FFFFFF] py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <div>
            <span className="text-xs font-semibold text-[#B23A2F]">Nguyên tắc vận hành cốt lõi</span>
            <h2 className="mt-2 font-serif text-2xl font-bold tracking-normal text-[#1B1B1B] sm:text-3xl">
              Tự động hóa hỗ trợ, con người giữ quyền quyết định
            </h2>
            <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#3A3A3A] max-w-md">
              HireVN xây dựng quy trình tuyển dụng minh bạch, đề cao tính xác thực của dữ liệu và trách nhiệm của hội
              đồng tuyển dụng đối với từng hồ sơ ứng viên.
            </p>
          </div>

          <div className="divide-y divide-[#E5E3DC] border-y border-[#E5E3DC] lg:border-t-0">
            {reviewPrinciples.map((item) => (
              <div key={item.title} className="py-4">
                <h3 className="font-serif text-xs font-bold text-[#1B1B1B]">{item.title}</h3>
                <p className="mt-1 text-xs text-[#3A3A3A] leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
