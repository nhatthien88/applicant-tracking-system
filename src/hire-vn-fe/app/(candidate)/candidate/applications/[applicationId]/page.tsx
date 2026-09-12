"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ApplicationDetailCard } from "@/components/application/application-detail-card";
import { LoadingState, ErrorState } from "@/components/ui/status-display";
import { getButtonClassName } from "@/components/ui/button";
import { getCandidateApplicationById } from "@/services/application-service";
import { ApplicationDetailResponse } from "@/types/application";
import { ApiRequestError } from "@/services/api";
import { getSafeVietnameseErrorMessage } from "@/lib/error-utils";
import { ArrowLeft } from "lucide-react";

interface ApplicationDetailPageProps {
  params: Promise<{ applicationId: string }> | { applicationId: string };
}

function ApplicationDetailContent({ rawId }: { rawId: string }) {
  const [application, setApplication] = useState<ApplicationDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [is404, setIs404] = useState(false);
  const [isForbidden, setIsForbidden] = useState(false);

  useEffect(() => {
    if (!/^[1-9]\d*$/.test(rawId)) return;

    const controller = new AbortController();
    const parsedId = Number(rawId);

    getCandidateApplicationById(parsedId, controller.signal)
      .then((data) => {
        setApplication(data);
        setIsLoading(false);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (err instanceof Error && err.name === "AbortError") return;

        if (err instanceof ApiRequestError) {
          if (err.status === 404) {
            setIs404(true);
          } else if (err.status === 403) {
            setIsForbidden(true);
          } else {
            setError(getSafeVietnameseErrorMessage(err, "Không thể tải chi tiết đơn ứng tuyển. Vui lòng thử lại sau."));
          }
        } else {
          setError("Không thể kết nối đến máy chủ. Vui lòng thử lại sau.");
        }
        setIsLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [rawId]);

  const handleRetry = async () => {
    setIsLoading(true);
    setError(null);
    setIs404(false);
    setIsForbidden(false);

    try {
      const data = await getCandidateApplicationById(Number(rawId));
      setApplication(data);
      setIsLoading(false);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 404) {
          setIs404(true);
        } else if (err.status === 403) {
          setIsForbidden(true);
        } else {
          setError(getSafeVietnameseErrorMessage(err, "Không thể tải chi tiết đơn ứng tuyển. Vui lòng thử lại sau."));
        }
      } else {
        setError("Không thể kết nối đến máy chủ. Vui lòng thử lại sau.");
      }
      setIsLoading(false);
    }
  };

  if (!/^[1-9]\d*$/.test(rawId)) {
    return (
      <div className="mx-auto my-12 max-w-md text-center">
        <ErrorState
          title="Không tìm thấy đơn ứng tuyển"
          message="Đơn ứng tuyển này không tồn tại hoặc bạn không có quyền truy cập."
        />
        <div className="mt-4">
          <Link href="/candidate/applications" className={getButtonClassName({ variant: "secondary", size: "sm" })}>
            Về danh sách đơn ứng tuyển
          </Link>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return <LoadingState message="Đang tải thông tin chi tiết đơn ứng tuyển..." />;
  }

  if (isForbidden) {
    return (
      <div className="mx-auto my-12 max-w-md text-center">
        <ErrorState
          title="Không có quyền truy cập"
          message="Bạn không có quyền xem thông tin chi tiết của đơn ứng tuyển này."
        />
        <div className="mt-4">
          <Link href="/candidate/applications" className={getButtonClassName({ variant: "secondary", size: "sm" })}>
            Về danh sách đơn ứng tuyển
          </Link>
        </div>
      </div>
    );
  }

  if (is404) {
    return (
      <div className="mx-auto my-12 max-w-md text-center">
        <ErrorState
          title="Không tìm thấy đơn ứng tuyển"
          message="Đơn ứng tuyển này không tồn tại hoặc bạn không có quyền truy cập."
        />
        <div className="mt-4">
          <Link href="/candidate/applications" className={getButtonClassName({ variant: "secondary", size: "sm" })}>
            Về danh sách đơn ứng tuyển
          </Link>
        </div>
      </div>
    );
  }

  if (error) {
    return <ErrorState title="Không thể tải chi tiết đơn ứng tuyển" message={error} onRetry={handleRetry} />;
  }

  if (application) {
    return <ApplicationDetailCard application={application} />;
  }

  return null;
}

export default function ApplicationDetailPage({ params }: ApplicationDetailPageProps) {
  const [resolvedId, setResolvedId] = useState<string | null>(null);

  useEffect(() => {
    let isSubscribed = true;
    Promise.resolve(params).then((resolved) => {
      if (!isSubscribed) return;
      const raw = resolved?.applicationId?.toString().trim() || "";
      setResolvedId(raw);
    });

    return () => {
      isSubscribed = false;
    };
  }, [params]);

  return (
    <div>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/candidate/applications"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B6B6B] hover:text-[#B23A2F] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại danh sách đơn ứng tuyển
          </Link>
        </div>

        {resolvedId === null ? (
          <LoadingState message="Đang tải thông tin chi tiết đơn ứng tuyển..." />
        ) : (
          <ApplicationDetailContent key={resolvedId} rawId={resolvedId} />
        )}
      </main>
    </div>
  );
}
