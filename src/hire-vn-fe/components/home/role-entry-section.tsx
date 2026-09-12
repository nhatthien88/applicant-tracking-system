import Link from "next/link";
import { getButtonClassName } from "@/components/ui/button";

export function RoleEntrySection() {
  return (
    <section className="border-t border-[#E5E3DC] bg-[#FFFFFF] py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="border-b border-[#E5E3DC] pb-4">
          <h2 className="font-serif text-xl font-bold tracking-normal text-[#1B1B1B] sm:text-2xl">
            Phân định cổng nghiệp vụ theo đối tượng
          </h2>
          <p className="mt-1 text-xs text-[#6B6B6B]">
            Hệ thống tách bạch quyền hạn và luồng làm việc giữa người tìm việc và bộ phận tuyển dụng
          </p>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-2 lg:divide-x lg:divide-[#E5E3DC]">
          {/* Cổng Ứng viên */}
          <div className="flex flex-col justify-between">
            <div>
              <h3 className="font-serif text-base font-bold text-[#1B1B1B]">Cổng thông tin Ứng viên</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#3A3A3A]">
                Dành cho người tìm việc tra cứu các vị trí tuyển dụng công khai, khởi tạo hồ sơ trực tuyến, tải lên bản
                CV gốc định dạng PDF và theo dõi toàn bộ tiến trình xử lý đơn ứng tuyển.
              </p>
              <div className="mt-4 border-t border-[#E5E3DC] pt-3">
                <span className="text-[11px] font-semibold text-[#1B1B1B]">Các nghiệp vụ chính:</span>
                <p className="mt-1 text-xs text-[#6B6B6B] leading-relaxed">
                  Tra cứu tin tuyển dụng · Nộp và quản lý tối đa 3 CV PDF · Xem chi tiết phản hồi và trạng thái đơn ứng
                  tuyển.
                </p>
              </div>
            </div>
            <div className="mt-6 pt-2">
              <Link href="/jobs" className={getButtonClassName({ variant: "secondary", size: "sm" })}>
                Truy cập cổng ứng viên
              </Link>
            </div>
          </div>

          {/* Cổng Nhà tuyển dụng */}
          <div className="flex flex-col justify-between lg:pl-8">
            <div>
              <h3 className="font-serif text-base font-bold text-[#1B1B1B]">Không gian Nhà tuyển dụng</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#3A3A3A]">
                Dành cho nhân sự và hội đồng tuyển dụng khởi tạo tin tuyển dụng, tiếp nhận hồ sơ ứng viên, rà soát dữ
                liệu trích xuất kèm nguồn gốc minh bạch và thực hiện đánh giá xếp hạng.
              </p>
              <div className="mt-4 border-t border-[#E5E3DC] pt-3">
                <span className="text-[11px] font-semibold text-[#1B1B1B]">Các nghiệp vụ chính:</span>
                <p className="mt-1 text-xs text-[#6B6B6B] leading-relaxed">
                  Quản lý tin tuyển dụng · Rà soát và xác nhận nội dung CV · Cấu hình trọng số matching và cập nhật
                  quyết định.
                </p>
              </div>
            </div>
            <div className="mt-6 pt-2">
              <Link href="/hr/jobs" className={getButtonClassName({ variant: "primary", size: "sm" })}>
                Truy cập cổng nhà tuyển dụng
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
