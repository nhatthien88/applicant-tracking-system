"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LoadingState, ErrorState } from "@/components/ui/status-display";
import { ApplicationStatus, ApplicationStatusHistoryResponse } from "@/types/application";
import { getHrApplicationStatusHistory } from "@/services/application-service";
import { ApiRequestError } from "@/services/api";
import { formatDateTime } from "@/lib/date-utils";
import { getSafeVietnameseErrorMessage } from "@/lib/error-utils";
import { History, ArrowRight, User, Calendar, RotateCw, ChevronLeft, ChevronRight } from "lucide-react";

interface ApplicationStatusHistoryProps {
  jobId: number;
  applicationId: number;
  refreshTrigger?: number;
}

const PAGE_SIZE = 5;

export function ApplicationStatusHistory({ jobId, applicationId, refreshTrigger = 0 }: ApplicationStatusHistoryProps) {
  const [historyItems, setHistoryItems] = useState<ApplicationStatusHistoryResponse[]>([]);
  const [currentPage, setCurrentPage] = useState(1); // 1-based for UI
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const prevRefreshTriggerRef = useRef(refreshTrigger);

  const fetchHistory = useCallback(
    async (pageToLoad: number, signal?: AbortSignal, jumpToLastOnSuccess = false) => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await getHrApplicationStatusHistory(jobId, applicationId, pageToLoad - 1, PAGE_SIZE, signal);

        const newTotal = response.total;
        const computedTotalPages = Math.max(1, Math.ceil(newTotal / PAGE_SIZE));

        setTotalCount(newTotal);
        setTotalPages(computedTotalPages);

        if (jumpToLastOnSuccess && computedTotalPages > pageToLoad) {
          // If a new event was created and is on a later page, fetch the last page
          const lastPageResponse = await getHrApplicationStatusHistory(
            jobId,
            applicationId,
            computedTotalPages - 1,
            PAGE_SIZE,
            signal,
          );
          setHistoryItems(lastPageResponse.data || []);
          setCurrentPage(computedTotalPages);
        } else {
          setHistoryItems(response.data || []);
          setCurrentPage(pageToLoad);
        }

        setIsLoading(false);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (err instanceof Error && err.name === "AbortError") return;

        setIsLoading(false);
        if (err instanceof ApiRequestError) {
          setError(getSafeVietnameseErrorMessage(err, "Không thể tải lịch sử thay đổi trạng thái."));
        } else {
          setError("Không thể kết nối đến máy chủ khi tải lịch sử.");
        }
      }
    },
    [jobId, applicationId],
  );

  // Initial load
  useEffect(() => {
    let isSubscribed = true;
    const controller = new AbortController();

    getHrApplicationStatusHistory(jobId, applicationId, 0, PAGE_SIZE, controller.signal)
      .then((response) => {
        if (!isSubscribed) return;
        setTotalCount(response.total);
        setTotalPages(Math.max(1, Math.ceil(response.total / PAGE_SIZE)));
        setHistoryItems(response.data || []);
        setCurrentPage(1);
        setError(null);
        setIsLoading(false);
      })
      .catch((err) => {
        if (!isSubscribed) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (err instanceof Error && err.name === "AbortError") return;

        setIsLoading(false);
        if (err instanceof ApiRequestError) {
          setError(getSafeVietnameseErrorMessage(err, "Không thể tải lịch sử thay đổi trạng thái."));
        } else {
          setError("Không thể kết nối đến máy chủ khi tải lịch sử.");
        }
      });

    return () => {
      isSubscribed = false;
      controller.abort();
    };
  }, [jobId, applicationId]);

  // Handle refreshTrigger changes (e.g. after a status update)
  useEffect(() => {
    if (refreshTrigger > prevRefreshTriggerRef.current) {
      prevRefreshTriggerRef.current = refreshTrigger;
      let isSubscribed = true;
      const controller = new AbortController();

      getHrApplicationStatusHistory(jobId, applicationId, 0, PAGE_SIZE, controller.signal)
        .then(async (response) => {
          if (!isSubscribed) return;
          const newTotal = response.total;
          const computedTotalPages = Math.max(1, Math.ceil(newTotal / PAGE_SIZE));
          setTotalCount(newTotal);
          setTotalPages(computedTotalPages);

          if (computedTotalPages > 1) {
            const lastPageRes = await getHrApplicationStatusHistory(
              jobId,
              applicationId,
              computedTotalPages - 1,
              PAGE_SIZE,
              controller.signal,
            );
            if (!isSubscribed) return;
            setHistoryItems(lastPageRes.data || []);
            setCurrentPage(computedTotalPages);
          } else {
            setHistoryItems(response.data || []);
            setCurrentPage(1);
          }
          setError(null);
          setIsLoading(false);
        })
        .catch((err) => {
          if (!isSubscribed) return;
          if (err instanceof DOMException && err.name === "AbortError") return;
          if (err instanceof Error && err.name === "AbortError") return;
          setIsLoading(false);
          if (err instanceof ApiRequestError) {
            setError(getSafeVietnameseErrorMessage(err, "Không thể tải lịch sử thay đổi trạng thái."));
          } else {
            setError("Không thể kết nối đến máy chủ khi tải lịch sử.");
          }
        });

      return () => {
        isSubscribed = false;
        controller.abort();
      };
    }
  }, [refreshTrigger, jobId, applicationId]);

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages || newPage === currentPage || isLoading) return;
    fetchHistory(newPage);
  };

  const getStatusBadge = (status: ApplicationStatus) => {
    switch (status) {
      case "PENDING":
        return <Badge variant="neutral">Chờ xử lý</Badge>;
      case "ACCEPTED":
        return <Badge variant="success">Được chấp nhận</Badge>;
      case "REJECTED":
        return <Badge variant="error">Bị từ chối</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  return (
    <Card className="border-[#E5E3DC] bg-[#FFFFFF] shadow-sm">
      <CardHeader className="border-b border-[#E5E3DC] pb-3 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-bold text-[#1B1B1B] flex items-center gap-2">
          <History className="h-4 w-4 text-[#B23A2F]" />
          Lịch sử thay đổi trạng thái
        </CardTitle>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => fetchHistory(currentPage)}
          disabled={isLoading}
          className="h-7 px-2 text-[11px] gap-1 text-[#6B6B6B]"
        >
          <RotateCw className="h-3 w-3" />
          Tải lại
        </Button>
      </CardHeader>

      <CardContent className="p-6">
        {isLoading && historyItems.length === 0 && (
          <div className="py-4">
            <LoadingState message="Đang tải lịch sử trạng thái..." />
          </div>
        )}

        {error && (
          <div className="py-2">
            <ErrorState message={error} onRetry={() => fetchHistory(currentPage)} />
          </div>
        )}

        {!isLoading && !error && historyItems.length === 0 && (
          <div className="py-8 text-center text-xs text-[#6B6B6B]">
            <History className="mx-auto h-7 w-7 text-[#A09E97] mb-2 stroke-[1.5]" />
            <p className="font-medium text-[#1B1B1B]">Chưa có quyết định trạng thái nào</p>
            <p className="text-[11px] mt-0.5">Lịch sử sẽ được ghi nhận khi có sự thay đổi trạng thái xét duyệt.</p>
          </div>
        )}

        {historyItems.length > 0 && (
          <div className="space-y-4">
            <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-[1px] before:bg-[#E5E3DC]">
              {historyItems.map((item) => (
                <div key={item.id} className="relative group text-xs">
                  {/* Timeline dot */}
                  <div className="absolute -left-6 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#FFFFFF] border border-[#B23A2F] text-[#B23A2F]">
                    <div className="h-2 w-2 rounded-full bg-[#B23A2F]" />
                  </div>

                  <div className="rounded-[4px] border border-[#E5E3DC] bg-[#FAF9F6] p-3.5 space-y-2">
                    {/* Status transition */}
                    <div className="flex flex-wrap items-center gap-2">
                      {getStatusBadge(item.fromStatus)}
                      <ArrowRight className="h-3.5 w-3.5 text-[#6B6B6B]" />
                      {getStatusBadge(item.toStatus)}
                    </div>

                    {/* Metadata: actor & time */}
                    <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#6B6B6B] pt-1">
                      <span className="flex items-center gap-1 font-medium text-[#3A3A3A]">
                        <User className="h-3 w-3 text-[#6B6B6B]" />
                        Người cập nhật #{item.changedByUserId}
                      </span>

                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3 text-[#6B6B6B]" />
                        {formatDateTime(item.changedAt)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-4 border-t border-[#E5E3DC] text-xs">
                <span className="text-[11px] text-[#6B6B6B]">
                  Trang {currentPage} / {totalPages} ({totalCount} sự kiện)
                </span>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage <= 1 || isLoading}
                    className="h-7 px-2 text-xs"
                    aria-label="Trang trước"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </Button>

                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage >= totalPages || isLoading}
                    className="h-7 px-2 text-xs"
                    aria-label="Trang tiếp"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
