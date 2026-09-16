import React from "react";

interface PageHeaderProps {
  /** Icon Lucide hiển thị bên trái tiêu đề */
  icon?: React.ReactNode;
  /** Tiêu đề trang — h1 */
  title: string;
  /** Mô tả ngắn bên dưới tiêu đề */
  description?: string;
  /** CTA hoặc action button bên phải */
  action?: React.ReactNode;
}

/**
 * Page header section dùng chung cho tất cả trang protected.
 * Nền surface-muted, border-bottom, padding chuẩn.
 */
export function PageHeader({ icon, title, description, action }: PageHeaderProps) {
  return (
    <div className="border-b border-[#E5E3DC] bg-[#EFECE6] px-6 py-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          {icon && <span className="mt-0.5 shrink-0 text-[#B23A2F]">{icon}</span>}
          <div>
            <h1 className="font-serif text-xl font-bold leading-tight text-[#1B1B1B]">{title}</h1>
            {description && <p className="mt-0.5 text-xs text-[#6B6B6B] leading-relaxed">{description}</p>}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </div>
  );
}
