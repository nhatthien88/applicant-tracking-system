import Link from "next/link";
import { getButtonClassName } from "@/components/ui/button";

const operatingRules = [
  {
    index: "01.",
    title: "Tiếp nhận và chuẩn hóa hồ sơ",
    description:
      "Hồ sơ ứng viên định dạng PDF được trích xuất tự động thành các trường dữ liệu kỹ năng, học vấn và quá trình công tác.",
  },
  {
    index: "02.",
    title: "Rà soát và đối chiếu văn bản gốc",
    description:
      "Nhà tuyển dụng trực tiếp kiểm chứng từng trường dữ liệu bóc tách đối chiếu với nguồn gốc trong CV trước khi đưa vào xét duyệt.",
  },
  {
    index: "03.",
    title: "Phân quyền và bảo mật dữ liệu",
    description:
      "Toàn bộ thông tin hồ sơ, lịch sử ứng tuyển và quyết định tuyển dụng được kiểm soát chặt chẽ theo vai trò người dùng.",
  },
];

export function HomeHero() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        {/* Cột trái: Giới thiệu hệ thống */}
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-normal text-[#1B1B1B] sm:text-5xl leading-tight">
            Hệ thống Quản trị Tuyển dụng và Rà soát Hồ sơ Ứng viên
          </h1>

          <p className="mt-6 text-sm sm:text-base leading-relaxed text-[#3A3A3A] max-w-xl">
            HireVN là nền tảng quản lý việc làm và tiếp nhận hồ sơ ứng viên theo quy chuẩn nhân sự Việt Nam. Hệ thống
            kết hợp khả năng trích xuất dữ liệu tự động với quy trình kiểm chứng thực tế của nhà tuyển dụng.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/jobs" className={getButtonClassName({ variant: "primary", size: "lg" })}>
              Xem tin tuyển dụng
            </Link>
            <Link href="/hr/jobs" className={getButtonClassName({ variant: "secondary", size: "lg" })}>
              Cổng nhà tuyển dụng
            </Link>
          </div>
        </div>

        {/* Cột phải: Quy định vận hành dạng văn bản hồ sơ, không dùng icon hay card hộp */}
        <div className="lg:border-l lg:border-[#E5E3DC] lg:pl-10">
          <div className="border-b border-[#E5E3DC] pb-3">
            <h2 className="font-serif text-sm font-bold text-[#1B1B1B]">Trích yếu quy chế vận hành hồ sơ</h2>
          </div>

          <div className="divide-y divide-[#E5E3DC]">
            {operatingRules.map((rule) => (
              <div key={rule.index} className="py-4">
                <div className="flex items-baseline gap-2">
                  <span className="font-serif text-xs font-semibold text-[#6B6B6B]">{rule.index}</span>
                  <h3 className="text-sm font-semibold text-[#1B1B1B]">{rule.title}</h3>
                </div>
                <p className="mt-1.5 pl-6 text-xs leading-relaxed text-[#3A3A3A]">{rule.description}</p>
              </div>
            ))}
          </div>

          <div className="border-t border-[#E5E3DC] pt-3 text-[11px] text-[#6B6B6B]">
            Hệ thống áp dụng kiến trúc kiểm chứng con người (Human-in-the-loop).
          </div>
        </div>
      </div>
    </section>
  );
}
