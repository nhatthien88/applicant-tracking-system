"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { RoleGuard } from "@/components/auth/role-guard";
import { PageHeader } from "@/components/layout/page-header";
import { HrJobTable } from "@/components/job/hr-job-table";
import { Pagination } from "@/components/ui/pagination";
import { LoadingState, ErrorState, EmptyState } from "@/components/ui/status-display";
import { Button, getButtonClassName } from "@/components/ui/button";
import { getHrJobs } from "@/services/job-service";
import { JobResponse } from "@/types/job";
import { ApiRequestError } from "@/services/api";
import { getSafeVietnameseErrorMessage } from "@/lib/error-utils";
import { Plus, RotateCw, AlertCircle, Briefcase } from "lucide-react";

const PAGE_SIZE = 10;

export default function HrJobsPage() {
  const [jobs, setJobs] = useState<JobResponse[]>([]);
  const [currentPage, setCurrentPage] = useState(1); // 1-based UI
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isForbidden, setIsForbidden] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    let isSubscribed = true;
    const controller = new AbortController();

    getHrJobs(currentPage - 1, PAGE_SIZE, controller.signal)
      .then((response) => {
        if (!isSubscribed) return;
        setJobs(response.data || []);
        setCurrentPage(response.page || currentPage);
        setTotal(response.total || 0);
        setError(null);
        setIsForbidden(false);
        setIsLoading(false);
      })
      .catch((err) => {
        if (!isSubscribed) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (err instanceof Error && err.name === "AbortError") return;

        if (err instanceof ApiRequestError && err.status === 403) {
          setIsForbidden(true);
        } else {
          setError(getSafeVietnameseErrorMessage(err, "Không thể tải danh sách tin tuyển dụng. Vui lòng thử lại sau."));
        }
        setIsLoading(false);
      });

    return () => {
      isSubscribed = false;
      controller.abort();
    };
  }, [currentPage, refreshTrigger]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages && newPage !== currentPage && !isLoading) {
      setIsLoading(true);
      setError(null);
      setCurrentPage(newPage);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleRefresh = () => {
    setIsLoading(true);
    setError(null);
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <RoleGuard allowedRoles={["HR"]}>
      <div className="flex flex-col">
        <PageHeader
          icon={<Briefcase className="h-5 w-5" strokeWidth={1.5} />}
          title="Quản lý Tin tuyển dụng"
          description="Danh sách các vị trí tuyển dụng, theo dõi vòng đời tin tuyển dụng và tiếp nhận hồ sơ"
          action={
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleRefresh}
                className="gap-1.5 text-xs text-[#3A3A3A]"
                disabled={isLoading}
              >
                <RotateCw className="h-3.5 w-3.5" />
                Làm mới
              </Button>
              <Link
                href="/hr/jobs/new"
                className={getButtonClassName({ variant: "primary", size: "sm", className: "gap-1.5 text-xs" })}
              >
                <Plus className="h-3.5 w-3.5" />
                Tạo tin tuyển dụng mới
              </Link>
            </div>
          }
        />

        <main className="px-6 py-6 space-y-6">
          {/* Error Banner when jobs are already loaded */}
          {error && jobs.length > 0 && (
            <div
              role="alert"
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[4px] border border-[#8C2E24]/30 bg-[#FDF3F2] p-4 text-xs text-[#8C2E24]"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-[#8C2E24]" />
                <span>{error}</span>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleRefresh}
                disabled={isLoading}
                className="shrink-0 border-[#8C2E24]/30 text-[#8C2E24] hover:bg-[#FBE8E6] text-xs h-7 px-3"
              >
                Thử lại
              </Button>
            </div>
          )}

          {/* Content States */}
          {isLoading && jobs.length === 0 && <LoadingState message="Đang tải danh sách tin tuyển dụng..." />}

          {isForbidden && (
            <ErrorState
              title="Không có quyền truy cập"
              message="Bạn không có quyền quản lý hoặc xem danh sách tin tuyển dụng này."
            />
          )}

          {!isForbidden && error && jobs.length === 0 && (
            <ErrorState title="Không thể tải danh sách tin tuyển dụng" message={error} onRetry={handleRefresh} />
          )}

          {!isForbidden && !isLoading && !error && jobs.length === 0 && (
            <EmptyState
              title="Chưa có tin tuyển dụng nào"
              description="Bạn chưa đăng tin tuyển dụng nào trên hệ thống. Hãy tạo tin tuyển dụng đầu tiên để bắt đầu tiếp nhận hồ sơ ứng viên."
            >
              <div className="mt-4">
                <Link
                  href="/hr/jobs/new"
                  className={getButtonClassName({ variant: "primary", size: "sm", className: "gap-1.5 text-xs" })}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tạo tin tuyển dụng đầu tiên
                </Link>
              </div>
            </EmptyState>
          )}

          {!isForbidden && jobs.length > 0 && (
            <div className="space-y-6">
              <HrJobTable jobs={jobs} />

              <Pagination
                currentPage={currentPage}
                pageSize={PAGE_SIZE}
                total={total}
                onPageChange={handlePageChange}
                disabled={isLoading}
              />
            </div>
          )}
        </main>
      </div>
    </RoleGuard>
  );
}
