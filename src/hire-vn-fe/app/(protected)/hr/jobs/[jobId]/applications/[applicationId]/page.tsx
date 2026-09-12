"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { RoleGuard } from "@/components/auth/role-guard";
import { LoadingState, ErrorState } from "@/components/ui/status-display";
import { Badge } from "@/components/ui/badge";
import { Button, getButtonClassName } from "@/components/ui/button";
import { CandidateInfoCard } from "@/components/application/candidate-info-card";
import { ResumeInfoCard } from "@/components/application/resume-info-card";
import { ApplicationTimelineCard } from "@/components/application/application-timeline-card";
import { ApplicationDecisionPanel } from "@/components/application/application-decision-panel";
import { ApplicationStatusHistory } from "@/components/application/application-status-history";
import { ApplicationParsedResumeSection } from "@/components/application/application-parsed-resume-section";
import { getHrApplicationById } from "@/services/application-service";
import { getParsedResume } from "@/services/resume-service";
import { ApplicationDetailResponse, ApplicationStatus } from "@/types/application";
import { ResumeReviewResponse } from "@/types/resume";
import { ApiRequestError } from "@/services/api";
import { ArrowLeft, Briefcase, RotateCw } from "lucide-react";
import { getSafeVietnameseErrorMessage } from "@/lib/error-utils";

interface HrApplicationDetailPageProps {
  params: Promise<{ jobId: string; applicationId: string }> | { jobId: string; applicationId: string };
}

function HrApplicationDetailContent({ rawJobId, rawAppId }: { rawJobId: string; rawAppId: string }) {
  const [application, setApplication] = useState<ApplicationDetailResponse | null>(null);
  const [parsedResume, setParsedResume] = useState<ResumeReviewResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingParsedResume, setIsLoadingParsedResume] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parsedResumeError, setParsedResumeError] = useState<string | null>(null);
  const [is404, setIs404] = useState(false);
  const [isForbidden, setIsForbidden] = useState(false);
  const [isParsedResume404, setIsParsedResume404] = useState(false);
  const [isParsedResume403, setIsParsedResume403] = useState(false);
  const [historyRefreshTrigger, setHistoryRefreshTrigger] = useState(0);

  const isValidJobId = /^[1-9]\d*$/.test(rawJobId) && Number(rawJobId) <= Number.MAX_SAFE_INTEGER;
  const isValidAppId = /^[1-9]\d*$/.test(rawAppId) && Number(rawAppId) <= Number.MAX_SAFE_INTEGER;
  const parsedJobId = isValidJobId ? Number(rawJobId) : null;
  const parsedAppId = isValidAppId ? Number(rawAppId) : null;

  const fetchApplicationData = useCallback(
    async (signal?: AbortSignal) => {
      if (!parsedJobId || !parsedAppId) return;

      setIsLoading(true);
      setError(null);
      setParsedResumeError(null);
      setIsForbidden(false);
      setIs404(false);
      setIsParsedResume404(false);
      setIsParsedResume403(false);

      try {
        const appData = await getHrApplicationById(parsedJobId, parsedAppId, signal);

        // Kiểm tra an toàn: Đơn ứng tuyển phải thuộc đúng jobId
        if (appData.job?.id !== parsedJobId) {
          setIs404(true);
          setIsLoading(false);
          return;
        }

        setApplication(appData);
        setIsLoading(false);

        // Kiểm tra điều kiện parsingStatus trước khi gọi /parsed-resume
        if (appData.resume?.parsingStatus === "SUCCESS") {
          setIsLoadingParsedResume(true);
          try {
            const resumeData = await getParsedResume(parsedJobId, parsedAppId, signal);
            setParsedResume(resumeData);
          } catch (resumeErr) {
            if (resumeErr instanceof DOMException && resumeErr.name === "AbortError") return;
            if (resumeErr instanceof Error && resumeErr.name === "AbortError") return;

            if (resumeErr instanceof ApiRequestError) {
              if (resumeErr.status === 404) {
                setIsParsedResume404(true);
              } else if (resumeErr.status === 403) {
                setIsParsedResume403(true);
              } else {
                setParsedResumeError(getSafeVietnameseErrorMessage(resumeErr, "Không thể tải dữ liệu trích xuất CV."));
              }
            } else {
              setParsedResumeError("Không thể tải dữ liệu trích xuất CV. Vui lòng thử lại sau.");
            }
          } finally {
            setIsLoadingParsedResume(false);
          }
        } else {
          setParsedResume(null);
        }
      } catch (err) {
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
      }
    },
    [parsedJobId, parsedAppId],
  );

  useEffect(() => {
    if (!isValidJobId || !isValidAppId || !parsedJobId || !parsedAppId) return;

    let isSubscribed = true;
    const controller = new AbortController();

    getHrApplicationById(parsedJobId, parsedAppId, controller.signal)
      .then(async (appData) => {
        if (!isSubscribed) return;
        if (appData.job?.id !== parsedJobId) {
          setIs404(true);
          setIsLoading(false);
          return;
        }

        setApplication(appData);
        setIsLoading(false);

        if (appData.resume?.parsingStatus === "SUCCESS") {
          setIsLoadingParsedResume(true);
          try {
            const resumeData = await getParsedResume(parsedJobId, parsedAppId, controller.signal);
            if (!isSubscribed) return;
            setParsedResume(resumeData);
          } catch (resumeErr) {
            if (!isSubscribed) return;
            if (resumeErr instanceof DOMException && resumeErr.name === "AbortError") return;
            if (resumeErr instanceof Error && resumeErr.name === "AbortError") return;

            if (resumeErr instanceof ApiRequestError) {
              if (resumeErr.status === 404) {
                setIsParsedResume404(true);
              } else if (resumeErr.status === 403) {
                setIsParsedResume403(true);
              } else {
                setParsedResumeError(getSafeVietnameseErrorMessage(resumeErr, "Không thể tải dữ liệu trích xuất CV."));
              }
            } else {
              setParsedResumeError("Không thể tải dữ liệu trích xuất CV. Vui lòng thử lại sau.");
            }
          } finally {
            if (isSubscribed) {
              setIsLoadingParsedResume(false);
            }
          }
        } else {
          setParsedResume(null);
        }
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
            setError(getSafeVietnameseErrorMessage(err, "Không thể tải chi tiết đơn ứng tuyển. Vui lòng thử lại sau."));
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
  }, [isValidJobId, isValidAppId, parsedJobId, parsedAppId]);

  const handleReviewSuccess = (updated: ResumeReviewResponse) => {
    setParsedResume(updated);
  };

  const handleStatusUpdated = (newStatus: ApplicationStatus) => {
    setApplication((prev) => (prev ? { ...prev, status: newStatus } : null));
    setHistoryRefreshTrigger((prev) => prev + 1);
    fetchApplicationData();
  };

  const handleReload = () => {
    fetchApplicationData();
    setHistoryRefreshTrigger((prev) => prev + 1);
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

  if (!isValidJobId || !isValidAppId || !parsedJobId || !parsedAppId || is404) {
    const hasValidJob = isValidJobId && parsedJobId !== null;
    return (
      <div className="mx-auto my-12 max-w-md text-center">
        <ErrorState
          title="Không tìm thấy đơn ứng tuyển"
          message="Hồ sơ ứng tuyển này không tồn tại hoặc không thuộc vị trí tuyển dụng được chỉ định."
        />
        <div className="mt-4">
          {hasValidJob ? (
            <Link
              href={`/hr/jobs/${rawJobId}/applications`}
              className={getButtonClassName({ variant: "secondary", size: "sm" })}
            >
              Về danh sách hồ sơ ứng tuyển
            </Link>
          ) : (
            <Link href="/hr/jobs" className={getButtonClassName({ variant: "secondary", size: "sm" })}>
              Về danh sách tin tuyển dụng
            </Link>
          )}
        </div>
      </div>
    );
  }

  if (isForbidden) {
    const hasValidJob = isValidJobId && parsedJobId !== null;
    return (
      <div className="mx-auto my-12 max-w-md text-center">
        <ErrorState
          title="Không có quyền truy cập"
          message="Bạn không có quyền xem thông tin chi tiết đơn ứng tuyển này."
        />
        <div className="mt-4">
          {hasValidJob ? (
            <Link
              href={`/hr/jobs/${rawJobId}/applications`}
              className={getButtonClassName({ variant: "secondary", size: "sm" })}
            >
              Về danh sách hồ sơ ứng tuyển
            </Link>
          ) : (
            <Link href="/hr/jobs" className={getButtonClassName({ variant: "secondary", size: "sm" })}>
              Về danh sách tin tuyển dụng
            </Link>
          )}
        </div>
      </div>
    );
  }

  if (isLoading) {
    return <LoadingState message="Đang tải chi tiết hồ sơ ứng tuyển..." />;
  }

  if (error) {
    return (
      <ErrorState title="Không thể tải chi tiết đơn ứng tuyển" message={error} onRetry={() => fetchApplicationData()} />
    );
  }

  if (!application) return null;

  const isResumeReviewed = parsedResume?.reviewStatus === "REVIEWED";

  return (
    <div className="space-y-8">
      {/* Breadcrumb & Navigation */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Link
            href={`/hr/jobs/${rawJobId}/applications`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B6B6B] hover:text-[#B23A2F] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại danh sách hồ sơ ứng tuyển
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-serif text-2xl font-bold tracking-normal text-[#1B1B1B]">
              Đơn ứng tuyển #{application.id}
            </h1>
            {getStatusBadge(application.status)}
          </div>
          <p className="text-xs text-[#6B6B6B]">
            Vị trí ứng tuyển: <strong className="text-[#1B1B1B]">{application.job.title}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleReload}
            className="gap-1.5 text-xs text-[#3A3A3A]"
            disabled={isLoading || isLoadingParsedResume}
          >
            <RotateCw className="h-3.5 w-3.5" />
            Làm mới
          </Button>

          <Link
            href={`/hr/jobs/${rawJobId}`}
            className={getButtonClassName({
              variant: "secondary",
              size: "sm",
              className: "gap-1.5 text-xs",
            })}
          >
            <Briefcase className="h-3.5 w-3.5" />
            Chi tiết tin tuyển dụng
          </Link>
        </div>
      </div>

      {/* Overview Grid: Candidate & Resume Info + Decision & Timeline */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column (2 cols): Candidate, Resume Info & Decision Panel */}
        <div className="space-y-6 lg:col-span-2">
          <CandidateInfoCard candidate={application.candidate} />
          <ResumeInfoCard resume={application.resume} jobId={parsedJobId} applicationId={parsedAppId} />
          <ApplicationDecisionPanel
            jobId={parsedJobId}
            applicationId={parsedAppId}
            currentStatus={application.status}
            isResumeReviewed={isResumeReviewed}
            onStatusUpdated={handleStatusUpdated}
          />
        </div>

        {/* Right Column (1 col): Timeline & Status History */}
        <div className="space-y-6">
          <ApplicationTimelineCard
            status={application.status}
            createdAt={application.createdAt}
            reviewedAt={application.reviewedAt}
            updatedAt={application.updatedAt}
          />

          <ApplicationStatusHistory
            jobId={parsedJobId}
            applicationId={parsedAppId}
            refreshTrigger={historyRefreshTrigger}
          />
        </div>
      </div>

      {/* Phase 7: Khu vực Rà soát & Biên tập CV AI (Parsed Resume Review) */}
      <ApplicationParsedResumeSection
        jobId={parsedJobId}
        applicationId={parsedAppId}
        parsingStatus={application.resume.parsingStatus}
        isLoadingParsedResume={isLoadingParsedResume}
        parsedResume={parsedResume}
        parsedResumeError={parsedResumeError}
        isParsedResume404={isParsedResume404}
        isParsedResume403={isParsedResume403}
        onReviewSuccess={handleReviewSuccess}
        onReload={handleReload}
      />
    </div>
  );
}

export default function HrApplicationDetailPage({ params }: HrApplicationDetailPageProps) {
  const [resolvedIds, setResolvedIds] = useState<{ rawJobId: string; rawAppId: string } | null>(null);

  useEffect(() => {
    let isSubscribed = true;
    Promise.resolve(params).then((resolved) => {
      if (!isSubscribed) return;
      const rawJobId = resolved?.jobId?.toString().trim() || "";
      const rawAppId = resolved?.applicationId?.toString().trim() || "";
      setResolvedIds({ rawJobId, rawAppId });
    });

    return () => {
      isSubscribed = false;
    };
  }, [params]);

  return (
    <RoleGuard allowedRoles={["HR"]}>
      <div className="min-h-full bg-[#F7F6F2]">
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          {resolvedIds === null ? (
            <LoadingState message="Đang tải chi tiết hồ sơ ứng tuyển..." />
          ) : (
            <HrApplicationDetailContent
              key={`${resolvedIds.rawJobId}-${resolvedIds.rawAppId}`}
              rawJobId={resolvedIds.rawJobId}
              rawAppId={resolvedIds.rawAppId}
            />
          )}
        </main>
      </div>
    </RoleGuard>
  );
}
