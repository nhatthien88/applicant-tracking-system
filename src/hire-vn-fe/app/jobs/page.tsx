"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { AppHeader } from "@/components/layout/app-header";
import { JobCard } from "@/components/job/job-card";
import { Pagination } from "@/components/ui/pagination";
import { LoadingState, ErrorState, EmptyState } from "@/components/ui/status-display";
import { Button, getButtonClassName } from "@/components/ui/button";
import { getCandidateJobs } from "@/services/job-service";
import { JobResponse } from "@/types/job";
import { useAuth } from "@/context/auth-context";
import { getSafeVietnameseErrorMessage } from "@/lib/error-utils";
import { FileText, RotateCw, AlertCircle } from "lucide-react";

const DEFAULT_PAGE_SIZE = 10;

export default function JobsPage() {
  const { isAuthenticated, role } = useAuth();
  const [jobs, setJobs] = useState<JobResponse[]>([]);
  const [page, setPage] = useState(1); // 1-based UI
  const [pageSize] = useState(DEFAULT_PAGE_SIZE);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    let isSubscribed = true;
    const controller = new AbortController();

    getCandidateJobs(page - 1, pageSize, controller.signal)
      .then((response) => {
        if (!isSubscribed) return;
        setJobs(response.data || []);
        setPage(response.page || page);
        setTotal(response.total || 0);
        setError(null);
        setIsLoading(false);
      })
      .catch((err) => {
        if (!isSubscribed) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (err instanceof Error && err.name === "AbortError") return;

        setError(getSafeVietnameseErrorMessage(err, "Không thể tải danh sách việc làm. Vui lòng thử lại sau."));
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
    <div className="min-h-screen bg-[#F7F6F2]">
      <AppHeader />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col gap-4 border-b border-[#E5E3DC] pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-serif text-2xl font-bold tracking-normal text-[#1B1B1B]">
              Danh sách Vị trí Tuyển dụng
            </h1>
            <p className="mt-1 text-xs text-[#6B6B6B]">
              Các cơ hội nghề nghiệp đang mở tuyển tại hệ thống tuyển dụng HireVN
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

            {isAuthenticated && role === "CANDIDATE" && (
              <Link
                href="/candidate/resumes"
                className={getButtonClassName({ variant: "primary", size: "sm", className: "gap-1.5 text-xs" })}
              >
                <FileText className="h-3.5 w-3.5" />
                Hồ sơ CV của tôi
              </Link>
            )}
          </div>
        </div>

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

        {/* Content Area */}
        {isLoading && jobs.length === 0 && <LoadingState message="Đang tải danh sách việc làm..." />}

        {error && jobs.length === 0 && (
          <ErrorState title="Không thể tải danh sách việc làm" message={error} onRetry={handleRefresh} />
        )}

        {!isLoading && !error && jobs.length === 0 && (
          <EmptyState
            title="Hiện chưa có vị trí tuyển dụng nào"
            description="Hiện tại chưa có tin tuyển dụng nào đang mở tuyển. Vui lòng quay lại kiểm tra sau."
          />
        )}

        {jobs.length > 0 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3">
              {jobs.map((job) => (
                <JobCard key={job.id} job={job} />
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
