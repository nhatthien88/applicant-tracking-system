"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/layout/app-header";
import { JobDetailCard } from "@/components/job/job-detail-card";
import { JobApplyModal } from "@/components/job/job-apply-modal";
import { LoadingState, ErrorState } from "@/components/ui/status-display";
import { getButtonClassName } from "@/components/ui/button";
import { getCandidateJobById } from "@/services/job-service";
import { JobResponse } from "@/types/job";
import { ApiRequestError } from "@/services/api";
import { useAuth } from "@/context/auth-context";
import { getSafeVietnameseErrorMessage } from "@/lib/error-utils";
import { createLoginRedirectUrl } from "@/lib/auth-redirect";
import { ArrowLeft, AlertCircle } from "lucide-react";

interface JobDetailPageProps {
  params: Promise<{ jobId: string }> | { jobId: string };
}

export default function JobDetailPage({ params }: JobDetailPageProps) {
  const router = useRouter();
  const { isAuthenticated, role } = useAuth();

  const [jobId, setJobId] = useState<number | null>(null);
  const [job, setJob] = useState<JobResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [is404, setIs404] = useState(false);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  useEffect(() => {
    let isSubscribed = true;
    const controller = new AbortController();

    Promise.resolve(params).then((resolved) => {
      if (!isSubscribed) return;
      const rawId = resolved?.jobId?.toString().trim();

      // Validate strictly that jobId is a positive integer (e.g. 101, not 101abc, 0, or -5)
      const isValidPositiveInt = /^[1-9]\d*$/.test(rawId || "");
      if (!isValidPositiveInt) {
        setIs404(true);
        setIsLoading(false);
        return;
      }

      const parsedId = Number(rawId);
      setJobId(parsedId);

      getCandidateJobById(parsedId, controller.signal)
        .then((data) => {
          if (!isSubscribed) return;
          setJob(data);
          setIsLoading(false);
        })
        .catch((err) => {
          if (!isSubscribed) return;
          if (err instanceof DOMException && err.name === "AbortError") return;
          if (err instanceof Error && err.name === "AbortError") return;

          if (err instanceof ApiRequestError && err.status === 404) {
            setIs404(true);
          } else {
            setError(
              getSafeVietnameseErrorMessage(
                err,
                "Không thể tải thông tin chi tiết vị trí việc làm. Vui lòng thử lại sau.",
              ),
            );
          }
          setIsLoading(false);
        });
    });

    return () => {
      isSubscribed = false;
      controller.abort();
    };
  }, [params]);

  const fetchJob = useCallback(async (id: number, signal?: AbortSignal) => {
    setIsLoading(true);
    setError(null);
    setIs404(false);

    try {
      const data = await getCandidateJobById(id, signal);
      setJob(data);
      setIsLoading(false);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (err instanceof Error && err.name === "AbortError") return;

      if (err instanceof ApiRequestError && err.status === 404) {
        setIs404(true);
      } else {
        setError(
          getSafeVietnameseErrorMessage(err, "Không thể tải thông tin chi tiết vị trí việc làm. Vui lòng thử lại sau."),
        );
      }
      setIsLoading(false);
    }
  }, []);

  const handleApplyClick = () => {
    setAuthNotice(null);

    if (!jobId) return;

    if (!isAuthenticated) {
      router.push(createLoginRedirectUrl(`/jobs/${jobId}`));
      return;
    }

    if (role !== "CANDIDATE") {
      setAuthNotice("Chức năng nộp hồ sơ ứng tuyển chỉ dành cho tài khoản Ứng viên (CANDIDATE).");
      return;
    }

    setIsApplyModalOpen(true);
  };

  const canApply = isAuthenticated ? role === "CANDIDATE" : true;

  return (
    <div className="min-h-screen bg-[#F7F6F2]">
      <AppHeader />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Navigation Breadcrumb */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/jobs"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B6B6B] hover:text-[#B23A2F] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại danh sách việc làm
          </Link>
        </div>

        {/* Role Warning Notice if HR/ADMIN tries to apply */}
        {authNotice && (
          <div
            role="alert"
            className="mb-6 flex items-start justify-between gap-3 rounded-[4px] border border-[#EEDCC3] bg-[#FAF4EB] p-3.5 text-xs text-[#A8752E]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{authNotice}</span>
            </div>
            <button onClick={() => setAuthNotice(null)} className="text-xs text-[#A8752E] hover:underline">
              Đóng
            </button>
          </div>
        )}

        {/* Content States */}
        {isLoading ? (
          <LoadingState message="Đang tải thông tin chi tiết vị trí việc làm..." />
        ) : is404 ? (
          <div className="mx-auto my-12 max-w-md text-center">
            <ErrorState
              title="Không tìm thấy vị trí tuyển dụng"
              message="Vị trí tuyển dụng này không tồn tại hoặc đã bị gỡ bỏ khỏi hệ thống."
            />
            <div className="mt-4">
              <Link href="/jobs" className={getButtonClassName({ variant: "secondary", size: "sm" })}>
                Về trang danh sách việc làm
              </Link>
            </div>
          </div>
        ) : error ? (
          <ErrorState title="Không thể tải tin tuyển dụng" message={error} onRetry={() => jobId && fetchJob(jobId)} />
        ) : job ? (
          <>
            <JobDetailCard job={job} onApplyClick={handleApplyClick} canApply={canApply} />

            <JobApplyModal job={job} isOpen={isApplyModalOpen} onClose={() => setIsApplyModalOpen(false)} />
          </>
        ) : null}
      </main>
    </div>
  );
}
