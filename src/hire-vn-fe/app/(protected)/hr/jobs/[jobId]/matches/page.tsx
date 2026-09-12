"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { RoleGuard } from "@/components/auth/role-guard";
import { MatchingConfigModal } from "@/components/matching/matching-config-modal";
import { MatchingExplanationModal } from "@/components/matching/matching-explanation-modal";
import { MatchingRankTable } from "@/components/matching/matching-rank-table";
import { MatchingBanners, MatchingConfigSummaryBar } from "@/components/matching/matching-banners";
import { LoadingState, EmptyState, ErrorState } from "@/components/ui/status-display";
import { Pagination } from "@/components/ui/pagination";
import { Button, getButtonClassName } from "@/components/ui/button";
import { useMatchingRecalculation } from "@/hooks/use-matching-recalculation";
import { getHrJobById } from "@/services/job-service";
import { getMatchingConfig, getJobMatches } from "@/services/matching-service";
import { JobResponse } from "@/types/job";
import { MatchingConfigResponse, MatchResultResponse } from "@/types/matching";
import { ApiRequestError } from "@/services/api";
import { ArrowLeft, Sparkles, Sliders, RotateCw, Users, AlertCircle } from "lucide-react";
import { getSafeVietnameseErrorMessage } from "@/lib/error-utils";

const PAGE_SIZE = 10;

interface HrMatchesPageProps {
  params: Promise<{ jobId: string }> | { jobId: string };
}

function HrMatchesContent({ rawId }: { rawId: string }) {
  const [job, setJob] = useState<JobResponse | null>(null);
  const [config, setConfig] = useState<MatchingConfigResponse | null>(null);
  const [matches, setMatches] = useState<MatchResultResponse[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [is404, setIs404] = useState(false);
  const [isForbidden, setIsForbidden] = useState(false);

  // Modals state
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [selectedExplanationMatch, setSelectedExplanationMatch] = useState<MatchResultResponse | null>(null);
  const monitoredRecalculationJobIdRef = useRef<number | null>(null);

  const isValidPositiveInt = /^[1-9]\d*$/.test(rawId) && Number(rawId) <= Number.MAX_SAFE_INTEGER;
  const parsedJobId = isValidPositiveInt ? Number(rawId) : null;
  const queryRecalculationJobId =
    typeof window === "undefined"
      ? null
      : (() => {
          const rawRecalculationJobId = new URLSearchParams(window.location.search).get("recalculationJobId");
          const parsedRecalculationJobId = rawRecalculationJobId ? Number(rawRecalculationJobId) : NaN;
          return Number.isSafeInteger(parsedRecalculationJobId) && parsedRecalculationJobId > 0
            ? parsedRecalculationJobId
            : null;
        })();

  // Fetch page data callback
  const fetchPageData = useCallback(
    async (page: number, signal?: AbortSignal) => {
      if (!parsedJobId) return;

      setIsLoading(true);
      setError(null);
      setIsForbidden(false);
      setIs404(false);

      try {
        const [jobData, configData, matchesData] = await Promise.all([
          getHrJobById(parsedJobId, signal),
          getMatchingConfig(parsedJobId, signal),
          getJobMatches(parsedJobId, page - 1, PAGE_SIZE, signal),
        ]);

        setJob(jobData);
        setConfig(configData);
        setMatches(matchesData.data || []);
        setCurrentPage(matchesData.page || page);
        setTotal(matchesData.total || 0);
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
            setError(getSafeVietnameseErrorMessage(err, "Không thể tải kết quả matching. Vui lòng thử lại sau."));
          }
        } else {
          setError("Không thể kết nối đến máy chủ. Vui lòng thử lại sau.");
        }
        setIsLoading(false);
      }
    },
    [parsedJobId],
  );

  // Recalculation hook with auto refresh on success
  const {
    isRecalculating,
    recalculationError,
    hasConcurrentJob409,
    recalculateSuccessMessage,
    triggerRecalculate,
    resetBanners,
    setSuccessMessage,
    monitorRecalculation,
  } = useMatchingRecalculation({
    onRecalculationSuccess: () => {
      fetchPageData(1);
    },
  });

  useEffect(() => {
    if (
      !parsedJobId ||
      !queryRecalculationJobId ||
      monitoredRecalculationJobIdRef.current === queryRecalculationJobId
    ) {
      return;
    }

    monitoredRecalculationJobIdRef.current = queryRecalculationJobId;
    monitorRecalculation(parsedJobId, queryRecalculationJobId);
  }, [monitorRecalculation, parsedJobId, queryRecalculationJobId]);

  useEffect(() => {
    if (!isValidPositiveInt || !parsedJobId) return;

    let isSubscribed = true;
    const controller = new AbortController();

    Promise.all([
      getHrJobById(parsedJobId, controller.signal),
      getMatchingConfig(parsedJobId, controller.signal),
      getJobMatches(parsedJobId, currentPage - 1, PAGE_SIZE, controller.signal),
    ])
      .then(([jobData, configData, matchesData]) => {
        if (!isSubscribed) return;
        setJob(jobData);
        setConfig(configData);
        setMatches(matchesData.data || []);
        setCurrentPage(matchesData.page || currentPage);
        setTotal(matchesData.total || 0);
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
            setError(getSafeVietnameseErrorMessage(err, "Không thể tải kết quả matching. Vui lòng thử lại sau."));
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

  const handleRefresh = () => {
    resetBanners();
    fetchPageData(currentPage);
  };

  const handlePageChange = (newPage: number) => {
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (newPage >= 1 && newPage <= totalPages && newPage !== currentPage) {
      setCurrentPage(newPage);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Reload config handler (does NOT swallow error, allowing modal to show failure)
  const reloadConfig = async () => {
    if (!parsedJobId) return;
    const freshConfig = await getMatchingConfig(parsedJobId);
    setConfig(freshConfig);
  };

  const handleRecalculate = () => {
    if (!parsedJobId) return;
    triggerRecalculate(parsedJobId);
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
          message="Bạn không có quyền quản lý hoặc xem kết quả matching của vị trí này."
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
      {/* Breadcrumb Navigation */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Link
            href={`/hr/jobs/${rawId}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B6B6B] hover:text-[#B23A2F] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại chi tiết tin tuyển dụng #{rawId}
          </Link>
          <h1 className="font-serif text-2xl font-bold tracking-normal text-[#1B1B1B]">
            {job ? `Kết quả khớp ứng viên — ${job.title}` : `Kết quả khớp ứng viên — Tin #${rawId}`}
          </h1>
          <p className="text-xs text-[#6B6B6B]">
            Bảng xếp hạng độ phù hợp và giải thích điểm khớp theo tiêu chí tuyển dụng
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setIsConfigModalOpen(true)}
            className="gap-1.5 text-xs text-[#3A3A3A]"
            disabled={isLoading || !config}
          >
            <Sliders className="h-3.5 w-3.5" />
            Cấu hình trọng số
          </Button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleRecalculate}
            disabled={isLoading || isRecalculating || hasConcurrentJob409}
            className="gap-1.5 text-xs"
          >
            <Sparkles className={`h-3.5 w-3.5 ${isRecalculating ? "animate-spin" : ""}`} />
            {isRecalculating ? "Đang tính lại điểm..." : "Tính lại điểm khớp"}
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleRefresh}
            className="gap-1.5 text-xs text-[#3A3A3A]"
            disabled={isLoading || isRecalculating}
          >
            <RotateCw className="h-3.5 w-3.5" />
            Làm mới
          </Button>

          <Link
            href={`/hr/jobs/${rawId}/applications`}
            className={getButtonClassName({
              variant: "secondary",
              size: "sm",
              className: "gap-1.5 text-xs text-[#3A3A3A]",
            })}
          >
            <Users className="h-3.5 w-3.5" />
            Hồ sơ ứng tuyển
          </Link>
        </div>
      </div>

      {/* Recalculation Status Banners */}
      <MatchingBanners
        hasConcurrentJob409={hasConcurrentJob409}
        isRecalculating={isRecalculating}
        recalculationError={recalculationError}
        recalculateSuccessMessage={recalculateSuccessMessage}
        onRefresh={handleRefresh}
      />

      {/* Active Config Summary Bar */}
      <MatchingConfigSummaryBar config={config} />

      {/* Error Banner when matches exist */}
      {error && matches.length > 0 && (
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
            disabled={isLoading || isRecalculating}
            className="shrink-0 border-[#8C2E24]/30 text-[#8C2E24] hover:bg-[#FBE8E6] text-xs h-7 px-3"
          >
            Thử lại
          </Button>
        </div>
      )}

      {/* Main Content States */}
      <div className="mt-4">
        {isLoading && matches.length === 0 ? (
          <LoadingState message="Đang tải kết quả xếp hạng matching..." />
        ) : error && matches.length === 0 ? (
          <div className="mx-auto my-8 max-w-md text-center">
            <ErrorState title="Không thể tải kết quả matching" message={error} onRetry={handleRefresh} />
          </div>
        ) : matches.length === 0 ? (
          <EmptyState
            title="Chưa có kết quả xếp hạng nào"
            description="Hiện tại chưa có dữ liệu xếp hạng khớp hồ sơ cho tin tuyển dụng này. Vui lòng bấm 'Tính lại điểm khớp' để hệ thống đánh giá các hồ sơ ứng tuyển đã được HR duyệt."
          >
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleRecalculate}
                disabled={isRecalculating || hasConcurrentJob409}
                className="gap-1.5 text-xs"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Tính lại điểm khớp ngay
              </Button>

              <Link
                href={`/hr/jobs/${rawId}/applications`}
                className={getButtonClassName({ variant: "secondary", size: "sm", className: "gap-1.5 text-xs" })}
              >
                <Users className="h-3.5 w-3.5" />
                Kiểm tra hồ sơ ứng tuyển
              </Link>
            </div>
          </EmptyState>
        ) : (
          <div className="space-y-6">
            <MatchingRankTable
              jobId={parsedJobId}
              matches={matches}
              onViewExplanation={(match) => setSelectedExplanationMatch(match)}
            />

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

      {/* Matching Config Modal */}
      {config && (
        <MatchingConfigModal
          isOpen={isConfigModalOpen}
          config={config}
          jobId={parsedJobId}
          onClose={() => setIsConfigModalOpen(false)}
          onSuccess={(updatedConfig) => {
            setConfig(updatedConfig);
            setSuccessMessage("Đã cập nhật cấu hình trọng số thành công.");
          }}
          onReload={reloadConfig}
        />
      )}

      {/* Score Explanation Modal */}
      {selectedExplanationMatch && (
        <MatchingExplanationModal
          isOpen={!!selectedExplanationMatch}
          match={selectedExplanationMatch}
          jobId={parsedJobId}
          onClose={() => setSelectedExplanationMatch(null)}
        />
      )}
    </div>
  );
}

export default function HrMatchesPage({ params }: HrMatchesPageProps) {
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
            <LoadingState message="Đang tải kết quả matching..." />
          ) : (
            <HrMatchesContent key={resolvedId} rawId={resolvedId} />
          )}
        </main>
      </div>
    </RoleGuard>
  );
}
