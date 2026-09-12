import React from "react";
import { Button } from "./button";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  currentPage: number; // 1-based
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
  className?: string;
}

export function Pagination({
  currentPage,
  pageSize,
  total,
  onPageChange,
  disabled = false,
  className = "",
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  if (totalPages <= 1) {
    return null;
  }

  const handlePrev = () => {
    if (currentPage > 1 && !disabled) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages && !disabled) {
      onPageChange(currentPage + 1);
    }
  };

  // Generate visible page numbers
  const getPageNumbers = (): (number | string)[] => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, "...", totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages);
      }
    }

    return pages;
  };

  const pageNumbers = getPageNumbers();

  const startItem = total === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, total);

  return (
    <div
      className={`flex flex-col items-center justify-between gap-3 border-t border-[#E5E3DC] pt-4 sm:flex-row ${className}`}
    >
      <div className="text-xs text-[#6B6B6B]">
        Hiển thị <span className="font-semibold text-[#1B1B1B]">{startItem}</span> -{" "}
        <span className="font-semibold text-[#1B1B1B]">{endItem}</span> trên tổng số{" "}
        <span className="font-semibold text-[#1B1B1B]">{total}</span> kết quả
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="secondary"
          size="sm"
          onClick={handlePrev}
          disabled={currentPage <= 1 || disabled}
          className="h-8 px-2.5 text-xs text-[#3A3A3A]"
          aria-label="Trang trước"
        >
          <ChevronLeft className="h-3.5 w-3.5 mr-0.5" />
          Trước
        </Button>

        <div className="flex items-center gap-1">
          {pageNumbers.map((page, index) => {
            if (typeof page === "string") {
              return (
                <span key={`ellipsis-${index}`} className="px-2 py-1 text-xs text-[#6B6B6B]">
                  ...
                </span>
              );
            }

            const isActive = page === currentPage;
            return (
              <Button
                key={`page-${page}`}
                variant={isActive ? "primary" : "ghost"}
                size="sm"
                onClick={() => onPageChange(page)}
                disabled={disabled}
                className={`h-8 w-8 p-0 text-xs ${
                  isActive ? "bg-[#B23A2F] text-white hover:bg-[#8C2E24]" : "text-[#3A3A3A] hover:bg-[#EFECE6]"
                }`}
                aria-label={`Trang ${page}`}
                aria-current={isActive ? "page" : undefined}
              >
                {page}
              </Button>
            );
          })}
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={handleNext}
          disabled={currentPage >= totalPages || disabled}
          className="h-8 px-2.5 text-xs text-[#3A3A3A]"
          aria-label="Trang tiếp theo"
        >
          Sau
          <ChevronRight className="h-3.5 w-3.5 ml-0.5" />
        </Button>
      </div>
    </div>
  );
}
