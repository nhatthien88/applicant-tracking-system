"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { ResumeUploadCard } from "@/components/resume/resume-upload-card";
import { ResumeListTable } from "@/components/resume/resume-list-table";
import { LoadingState, ErrorState, EmptyState } from "@/components/ui/status-display";
import { Button } from "@/components/ui/button";
import { getResumes, deleteResume, retryResumeParsing } from "@/services/resume-service";
import { ResumeResponse } from "@/types/resume";
import { getSafeVietnameseErrorMessage } from "@/lib/error-utils";
import { RotateCw, AlertCircle } from "lucide-react";

const POLLING_INTERVAL_MS = 3500;
const MAX_CONSECUTIVE_POLL_ERRORS = 3;

export default function CandidateResumesPage() {
  const [resumes, setResumes] = useState<ResumeResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [retryingId, setRetryingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [consecutiveErrors, setConsecutiveErrors] = useState(0);

  const isMountedRef = useRef(true);
  const pollAbortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (pollAbortControllerRef.current) {
        pollAbortControllerRef.current.abort();
      }
    };
  }, []);

  const fetchResumes = useCallback(async (showLoading = false, signal?: AbortSignal) => {
    if (showLoading) {
      setIsLoading(true);
      setPageError(null);
    }

    try {
      const response = await getResumes(signal);
      if (!isMountedRef.current) return;

      setResumes(response.data);
      if (showLoading) {
        setIsLoading(false);
      }
      setConsecutiveErrors(0);
    } catch (err) {
      if (!isMountedRef.current) return;
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (err instanceof Error && err.name === "AbortError") return;

      const errorMsg = getSafeVietnameseErrorMessage(err, "Không thể kết nối đến hệ thống. Vui lòng thử lại sau.");

      if (showLoading) {
        setPageError(errorMsg);
        setIsLoading(false);
      } else {
        setConsecutiveErrors((prev) => prev + 1);
      }
    }
  }, []);

  // Initial load
  useEffect(() => {
    let isSubscribed = true;
    const controller = new AbortController();

    getResumes(controller.signal)
      .then((response) => {
        if (!isSubscribed) return;
        setResumes(response.data);
        setIsLoading(false);
        setConsecutiveErrors(0);
      })
      .catch((err) => {
        if (!isSubscribed) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (err instanceof Error && err.name === "AbortError") return;
        const errorMsg = getSafeVietnameseErrorMessage(err, "Không thể kết nối đến hệ thống. Vui lòng thử lại sau.");
        setPageError(errorMsg);
        setIsLoading(false);
      });

    return () => {
      isSubscribed = false;
      controller.abort();
    };
  }, []);

  // Polling for PENDING or PROCESSING statuses
  const isPollingPaused = consecutiveErrors >= MAX_CONSECUTIVE_POLL_ERRORS;
  const hasProcessingResumes = resumes.some((r) => r.parsingStatus === "PENDING" || r.parsingStatus === "PROCESSING");

  useEffect(() => {
    if (isLoading || pageError || isPollingPaused || !hasProcessingResumes) {
      return;
    }

    const controller = new AbortController();
    pollAbortControllerRef.current = controller;

    const timer = setTimeout(() => {
      fetchResumes(false, controller.signal);
    }, POLLING_INTERVAL_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isLoading, pageError, isPollingPaused, hasProcessingResumes, fetchResumes, resumes, consecutiveErrors]);

  const handleUploadSuccess = () => {
    setActionError(null);
    setConsecutiveErrors(0);
    fetchResumes(false);
  };

  const handleDelete = async (resumeId: number) => {
    setActionError(null);
    setDeletingId(resumeId);
    try {
      await deleteResume(resumeId);
      if (!isMountedRef.current) return;
      setResumes((prev) => prev.filter((r) => r.id !== resumeId));
    } catch (err) {
      if (!isMountedRef.current) return;
      const msg = getSafeVietnameseErrorMessage(err, "Không thể xóa CV vào lúc này. Vui lòng thử lại sau.");
      setActionError(msg);
    } finally {
      if (isMountedRef.current) {
        setDeletingId(null);
      }
    }
  };

  const handleRetry = async (resumeId: number) => {
    setActionError(null);
    setRetryingId(resumeId);
    try {
      const updatedResume = await retryResumeParsing(resumeId);
      if (!isMountedRef.current) return;
      setResumes((prev) => prev.map((r) => (r.id === resumeId ? updatedResume : r)));
      setConsecutiveErrors(0);
    } catch (err) {
      if (!isMountedRef.current) return;
      const msg = getSafeVietnameseErrorMessage(
        err,
        "Không thể thử lại trích xuất CV vào lúc này. Vui lòng thử lại sau.",
      );
      setActionError(msg);
    } finally {
      if (isMountedRef.current) {
        setRetryingId(null);
      }
    }
  };

  const handleManualRefresh = () => {
    setConsecutiveErrors(0);
    setActionError(null);
    fetchResumes(false);
  };

  return (
    <div className="flex flex-col">
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-serif text-2xl font-bold tracking-normal text-[#1B1B1B]">Hồ sơ & CV của tôi</h1>
            <p className="mt-1 text-xs text-[#6B6B6B]">
              Tải lên và quản lý hồ sơ ứng tuyển cá nhân của bạn trong hệ thống tuyển dụng
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleManualRefresh}
              className="gap-1.5 text-xs text-[#3A3A3A]"
              disabled={isLoading}
            >
              <RotateCw className="h-3.5 w-3.5" />
              Làm mới
            </Button>
          </div>
        </div>

        {/* Action Error Banner */}
        {actionError && (
          <div
            role="alert"
            className="mb-6 flex items-start justify-between gap-3 rounded-[4px] border border-[#EFCBC8] bg-[#F8EDED] p-3.5 text-xs text-[#8C2E24]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{actionError}</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setActionError(null)}
              className="h-auto p-0 text-xs text-[#8C2E24] hover:underline"
            >
              Đóng
            </Button>
          </div>
        )}

        {/* Polling Interrupted Warning */}
        {isPollingPaused && (
          <div
            role="alert"
            className="mb-6 flex flex-col gap-2 rounded-[4px] border border-[#EEDCC3] bg-[#FAF4EB] p-3.5 sm:flex-row sm:items-center sm:justify-between text-xs text-[#A8752E]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>Không thể cập nhật trạng thái tự động do sự cố mạng. Bạn có thể bấm thử lại bên dưới.</span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleManualRefresh}
              className="h-7 shrink-0 text-xs text-[#A8752E]"
            >
              Thử tải lại
            </Button>
          </div>
        )}

        {/* Main Content Areas */}
        {isLoading ? (
          <LoadingState message="Đang tải danh sách hồ sơ CV..." />
        ) : pageError ? (
          <ErrorState title="Không thể tải danh sách CV" message={pageError} onRetry={() => fetchResumes(true)} />
        ) : (
          <div className="space-y-6">
            {/* Upload Card */}
            <ResumeUploadCard onUploadSuccess={handleUploadSuccess} currentCount={resumes.length} />

            {/* Resumes List or Empty State */}
            {resumes.length === 0 ? (
              <EmptyState
                title="Chưa có bản CV nào"
                description="Bạn chưa tải lên CV nào. Vui lòng chọn tệp PDF và tải lên để hệ thống phân tích và chuẩn bị hồ sơ ứng tuyển."
              />
            ) : (
              <ResumeListTable
                resumes={resumes}
                onDelete={handleDelete}
                deletingId={deletingId}
                onRetry={handleRetry}
                retryingId={retryingId}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
