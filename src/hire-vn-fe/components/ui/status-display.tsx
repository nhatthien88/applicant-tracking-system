import React from "react";
import { Loader2, Inbox, AlertOctagon, RotateCw } from "lucide-react";
import { Button } from "./button";

export function LoadingState({
  message = "Đang tải dữ liệu...",
  className = "",
}: {
  message?: string;
  className?: string;
}) {
  return (
    <div
      className={`flex min-h-[220px] flex-col items-center justify-center border border-dashed border-[#E5E3DC] bg-[#FFFFFF] p-8 text-center rounded-[4px] ${className}`}
    >
      <Loader2 className="h-6 w-6 animate-spin text-[#B23A2F]" />
      <p className="mt-3 text-xs font-medium text-[#6B6B6B]">{message}</p>
    </div>
  );
}

export function EmptyState({
  title = "Chưa có dữ liệu",
  description = "Hiện tại chưa có bản ghi nào để hiển thị trong mục này.",
  actionText,
  onAction,
  className = "",
  children,
}: {
  title?: string;
  description?: string;
  actionText?: string;
  onAction?: () => void;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={`flex min-h-[240px] flex-col items-center justify-center border border-dashed border-[#E5E3DC] bg-[#FFFFFF] p-8 text-center rounded-[4px] ${className}`}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-[4px] bg-[#F0EEEA] text-[#6B6B6B]">
        <Inbox className="h-5 w-5" />
      </div>
      <h4 className="mt-4 font-serif text-base font-bold text-[#1B1B1B]">{title}</h4>
      <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#6B6B6B]">{description}</p>
      {actionText && onAction && (
        <div className="mt-5">
          <Button variant="secondary" size="sm" onClick={onAction}>
            {actionText}
          </Button>
        </div>
      )}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Đã có lỗi xảy ra",
  message = "Không thể tải được dữ liệu vào lúc này. Vui lòng kiểm tra lại kết nối.",
  onRetry,
  className = "",
  children,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={`flex min-h-[240px] flex-col items-center justify-center border border-[#8C2E24]/20 bg-[#F8EDED]/40 p-8 text-center rounded-[4px] ${className}`}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-[4px] bg-[#F8EDED] text-[#8C2E24]">
        <AlertOctagon className="h-5 w-5" />
      </div>
      <h4 className="mt-4 font-serif text-base font-bold text-[#8C2E24]">{title}</h4>
      <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#8C2E24]/80">{message}</p>
      {onRetry && (
        <div className="mt-5">
          <Button variant="secondary" size="sm" onClick={onRetry} className="gap-1.5">
            <RotateCw className="h-3.5 w-3.5" />
            Thử lại
          </Button>
        </div>
      )}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
