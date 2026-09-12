"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { RoleGuard } from "@/components/auth/role-guard";
import { HrApplicationTable } from "@/components/application/hr-application-table";
import { LoadingState, EmptyState, ErrorState } from "@/components/ui/status-display";
import { Pagination } from "@/components/ui/pagination";
import { Button, getButtonClassName } from "@/components/ui/button";
import { getHrApplicationsByJob } from "@/services/application-service";
import { getHrJobById } from "@/services/job-service";
import { HrApplicationSummaryResponse } from "@/types/application";
import { JobResponse } from "@/types/job";
import { ApiRequestError } from "@/services/api";
import { ArrowLeft, RotateCw, Briefcase, AlertCircle } from "lucide-react";
import { getSafeVietnameseErrorMessage } from "@/lib/error-utils";

const PAGE_SIZE = 10;

interface HrApplicationsPageProps {
  params: Promise<{ jobId: string }> | { jobId: string };
}

function HrApplicationsContent({ rawId }: { rawId: string }) {
  const [job, setJob] = useState<JobResponse | null>(null);
  const [applications, setApplications] = useState<HrApplicationSummaryResponse[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [is404, setIs404] = useState(false);
  const [isForbidden, setIsForbidden] = useState(false);

  const isValidPositiveInt = /^[1-9]\d*$/.test(rawId) && Number(rawId) <= Number.MAX_SAFE_INTEGER;
  const parsedJobId = isValidPositiveInt ? Number(rawId) : null;

  const fetchApplicationsData = useCallback(
    async (page: number, signal?: AbortSignal) => {
      if (!parsedJobId) return;

      setIsLoading(true);
      setError(null);
      setIsForbidden(false);
      setIs404(false);

      try {
        const [jobData, appsResponse] = await Promise.all([
          getHrJobById(parsedJobId, signal),
          getHrApplicationsByJob(parsedJobId, page - 1, PAGE_SIZE, signal),
        ]);

        setJob(jobData);
        setApplications(appsResponse.data || []);
        setCurrentPage(appsResponse.page || page);
        setTotal(appsResponse.total || 0);
        setIsLoading(false);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (err instanceof Error && err.name === "AbortError") return;

        if (err instanceof ApiRequestError) {
          if (err.status === 404) {
            setIs404(true);
          } else if (err.status === 403) {
            setIsForbidden(true);
          } else {
            setError(
              getSafeVietnameseErrorMessage(err, "Không thể tải danh sách hồ sơ ứng tuyển. Vui lòng thử lại sau."),
            );
          }
        } else {
          setError("Không thể kết nối đến máy chủ. Vui lòng thử lại sau.");
        }
        setIsLoading(false);
      }
    },
    [parsedJobId],
  );

  useEffect(() => {
    if (!isValidPositiveInt || !parsedJobId) return;

    let isSubscribed = true;
    const controller = new AbortController();

    Promise.all([
      getHrJobById(parsedJobId, controller.signal),
      getHrApplicationsByJob(parsedJobId, currentPage - 1, PAGE_SIZE, controller.signal),
    ])
      .then(([jobData, appsResponse]) => {
        if (!isSubscribed) return;
        setJob(jobData);
        setApplications(appsResponse.data || []);
        setCurrentPage(appsResponse.page || currentPage);
        setTotal(appsResponse.total || 0);
        setError(null);
        setIsForbidden(false);
        setIsLoading(false);
      })
      .catch((err) => {
        if (!isSubscribed) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (err instanceof Error && err.name === "AbortError") return;

        if (err instanceof ApiRequestError) {
          if (err.status === 404) {
            setIs404(true);
          } else if (err.status === 403) {
            setIsForbidden(true);
          } else {
            setError(
              getSafeVietnameseErrorMessage(err, "Không thể tải danh sách hồ sơ ứng tuyển. Vui lòng thử lại sau."),
            );
          }
        } else {
          setError("Không thể kết nối đến máy chủ. Vui lòng thử lại sau.");
        }
        setIsLoading(false);
      });

    return () => {
      isSubscribed = false;
      controller.abort();
    };
  }, [parsedJobId, isValidPositiveInt, currentPage]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages && newPage !== currentPage) {
      setCurrentPage(newPage);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleRefresh = () => {
    fetchApplicationsData(currentPage);
  };

  if (!isValidPositiveInt || !parsedJobId || is404) {
    return (
      <div className="mx-auto my-12 max-w-md text-center">
        <ErrorState
          title="Không tìm thấy tin tuyển dụng"
          message="Tin tuyển dụng này không tồn tại hoặc bạn không có quyền quản lý."
        />
        <div className="mt-4">
          <Link href="/hr/jobs" className={getButtonClassName({ variant: "secondary", size: "sm" })}>
            Về danh sách tin tuyển dụng
          </Link>
        </div>
      </div>
    );
  }

  if (isForbidden) {
    return (
      <div className="mx-auto my-12 max-w-md text-center">
        <ErrorState
          title="Không có quyền truy cập"
          message="Bạn không có quyền quản lý hoặc xem danh sách hồ sơ ứng tuyển của vị trí này."
        />
        <div className="mt-4">
          <Link href="/hr/jobs" className={getButtonClassName({ variant: "secondary", size: "sm" })}>
            Về danh sách tin tuyển dụng
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col gap-4 border-b border-[#E5E3DC] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Link
            href={`/hr/jobs/${rawId}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B6B6B] hover:text-[#B23A2F] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại chi tiết tin tuyển dụng #{rawId}
          </Link>
          <h1 className="font-serif text-2xl font-bold tracking-normal text-[#1B1B1B]">
            {job ? `Hồ sơ ứng tuyển — ${job.title}` : `Hồ sơ ứng tuyển — Tin #${rawId}`}
          </h1>
          <p className="text-xs text-[#6B6B6B]">Danh sách các ứng viên đã nộp hồ sơ CV ứng tuyển cho vị trí này</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            href={`/hr/jobs/${rawId}`}
            className={getButtonClassName({
              variant: "primary",
              size: "sm",
              className: "gap-1.5 text-xs",
            })}
          >
            <Briefcase className="h-3.5 w-3.5" />
            Xem tin tuyển dụng
          </Link>
        </div>
      </div>

      {/* Error Banner when applications exist */}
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

      {/* Content States */}
      {isLoading && applications.length === 0 ? (
        <LoadingState message="Đang tải danh sách hồ sơ ứng tuyển..." />
      ) : error && applications.length === 0 ? (
        <div className="mx-auto my-8 max-w-md text-center">
          <ErrorState title="Không thể tải danh sách hồ sơ ứng tuyển" message={error} onRetry={handleRefresh} />
        </div>
      ) : applications.length === 0 ? (
        <EmptyState
          title="Chưa có ứng viên nào nộp hồ sơ"
          description="Hiện chưa có ứng viên nào nộp hồ sơ vào tin tuyển dụng này."
        >
          <div className="mt-2">
            <Link href={`/hr/jobs/${rawId}`} className={getButtonClassName({ variant: "secondary", size: "sm" })}>
              Quay lại chi tiết tin tuyển dụng
            </Link>
          </div>
        </EmptyState>
      ) : (
        <div className="space-y-4">
          <div className="rounded-[4px] border border-[#E5E3DC] bg-white overflow-hidden shadow-none">
            <HrApplicationTable applications={applications} jobId={parsedJobId} />
          </div>

          <Pagination
            currentPage={currentPage}
            pageSize={PAGE_SIZE}
            total={total}
            onPageChange={handlePageChange}
            disabled={isLoading}
          />
        </div>
      )}
    </div>
  );
}

export default function HrApplicationsPage({ params }: HrApplicationsPageProps) {
  const [resolvedId, setResolvedId] = useState<string | null>(null);

  useEffect(() => {
    let isSubscribed = true;
    Promise.resolve(params).then((resolved) => {
      if (!isSubscribed) return;
      const raw = resolved?.jobId?.toString().trim() || "";
      setResolvedId(raw);
    });

    return () => {
      isSubscribed = false;
    };
  }, [params]);

  return (
    <RoleGuard allowedRoles={["HR"]}>
      <div className="min-h-full bg-[#F7F6F2]">
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          {resolvedId === null ? (
            <LoadingState message="Đang tải danh sách hồ sơ ứng tuyển..." />
          ) : (
            <HrApplicationsContent key={resolvedId} rawId={resolvedId} />
          )}
        </main>
      </div>
    </RoleGuard>
  );
}
