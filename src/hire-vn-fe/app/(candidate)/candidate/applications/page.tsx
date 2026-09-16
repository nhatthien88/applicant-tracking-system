"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ApplicationCard } from "@/components/application/application-card";
import { Pagination } from "@/components/ui/pagination";
import { LoadingState, ErrorState, EmptyState } from "@/components/ui/status-display";
import { Button, getButtonClassName } from "@/components/ui/button";
import { getCandidateApplications } from "@/services/application-service";
import { CandidateApplicationSummaryResponse } from "@/types/application";
import { ApiRequestError } from "@/services/api";
import { getSafeVietnameseErrorMessage } from "@/lib/error-utils";
import { RotateCw, Briefcase, AlertCircle } from "lucide-react";

const DEFAULT_PAGE_SIZE = 10;

export default function CandidateApplicationsPage() {
  const [applications, setApplications] = useState<CandidateApplicationSummaryResponse[]>([]);
  const [page, setPage] = useState(1); // 1-based UI
  const [pageSize] = useState(DEFAULT_PAGE_SIZE);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isForbidden, setIsForbidden] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    let isSubscribed = true;
    const controller = new AbortController();

    getCandidateApplications(page - 1, pageSize, controller.signal)
      .then((response) => {
        if (!isSubscribed) return;
        setApplications(response.data || []);
        setPage(response.page || page);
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
          setError(getSafeVietnameseErrorMessage(err, "Không thể tải danh sách đơn ứng tuyển. Vui lòng thử lại sau."));
        }
        setIsLoading(false);
      });

    return () => {
      isSubscribed = false;
      controller.abort();
    };
  }, [page, pageSize, refreshTrigger]);

  const handlePageChange = (newPage: number) => {
    if (newPage === page || isLoading) return;
    setIsLoading(true);
    setError(null);
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleRefresh = () => {
    setIsLoading(true);
    setError(null);
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <div className="flex flex-col">
      <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="flex flex-col gap-4 border-b border-[#E5E3DC] pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-serif text-2xl font-bold tracking-normal text-[#1B1B1B]">Đơn ứng tuyển của tôi</h1>
            <p className="mt-1 text-xs text-[#6B6B6B]">
              Theo dõi tiến độ xét duyệt và trạng thái phản hồi cho các vị trí bạn đã ứng tuyển
            </p>
          </div>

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
              href="/jobs"
              className={getButtonClassName({ variant: "primary", size: "sm", className: "gap-1.5 text-xs" })}
            >
              <Briefcase className="h-3.5 w-3.5" />
              Tìm việc làm
            </Link>
          </div>
        </div>

        {/* Error Banner when applications are already loaded */}
        {error && applications.length > 0 && (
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

        {/* Content Area */}
        {isLoading && applications.length === 0 && <LoadingState message="Đang tải danh sách đơn ứng tuyển..." />}

        {isForbidden && (
          <ErrorState title="Không có quyền truy cập" message="Bạn không có quyền xem danh sách đơn ứng tuyển này." />
        )}

        {!isForbidden && error && applications.length === 0 && (
          <ErrorState title="Không thể tải danh sách đơn ứng tuyển" message={error} onRetry={handleRefresh} />
        )}

        {!isForbidden && !isLoading && !error && applications.length === 0 && (
          <EmptyState
            title="Bạn chưa có đơn ứng tuyển nào"
            description="Bạn chưa nộp đơn ứng tuyển cho vị trí việc làm nào. Hãy duyệt qua danh sách các cơ hội nghề nghiệp và nộp CV ngay."
          >
            <div className="mt-4">
              <Link
                href="/jobs"
                className={getButtonClassName({ variant: "primary", size: "sm", className: "gap-1.5 text-xs" })}
              >
                <Briefcase className="h-3.5 w-3.5" />
                Khám phá việc làm ngay
              </Link>
            </div>
          </EmptyState>
        )}

        {!isForbidden && applications.length > 0 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3">
              {applications.map((app) => (
                <ApplicationCard key={app.id} application={app} />
              ))}
            </div>

            <Pagination
              currentPage={page}
              pageSize={pageSize}
              total={total}
              onPageChange={handlePageChange}
              disabled={isLoading}
            />
          </div>
        )}
      </main>
    </div>
  );
}
