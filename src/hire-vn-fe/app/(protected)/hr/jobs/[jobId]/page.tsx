"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { RoleGuard } from "@/components/auth/role-guard";
import { HrJobForm } from "@/components/job/hr-job-form";
import { HrJobStatusActions } from "@/components/job/hr-job-status-actions";
import { LoadingState, ErrorState } from "@/components/ui/status-display";
import { Badge } from "@/components/ui/badge";
import { Button, getButtonClassName } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getHrJobById, updateHrJob, updateHrJobStatus } from "@/services/job-service";
import { JobResponse, JobStatus, UpdateJobRequest, CreateJobRequest } from "@/types/job";
import { ApiRequestError } from "@/services/api";
import { getSafeVietnameseErrorMessage } from "@/lib/error-utils";
import { formatDate } from "@/lib/date-utils";
import { ArrowLeft, Edit, Users, Sparkles, MapPin, Calendar, Tag, Briefcase, CheckCircle2, Gift } from "lucide-react";

interface HrJobDetailPageProps {
  params: Promise<{ jobId: string }> | { jobId: string };
}

function HrJobDetailContent({ rawId }: { rawId: string }) {
  const [job, setJob] = useState<JobResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [is404, setIs404] = useState(false);
  const [isForbidden, setIsForbidden] = useState(false);

  const isValidPositiveInt = /^[1-9]\d*$/.test(rawId) && Number(rawId) <= Number.MAX_SAFE_INTEGER;

  useEffect(() => {
    if (!isValidPositiveInt) return;

    const controller = new AbortController();
    const parsedId = Number(rawId);

    getHrJobById(parsedId, controller.signal)
      .then((data) => {
        setJob(data);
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
            setError(
              getSafeVietnameseErrorMessage(err, "Không thể tải thông tin tin tuyển dụng. Vui lòng thử lại sau."),
            );
          }
        } else {
          setError("Không thể kết nối đến máy chủ. Vui lòng thử lại sau.");
        }
        setIsLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [rawId, isValidPositiveInt]);

  const handleUpdate = async (data: CreateJobRequest | UpdateJobRequest) => {
    if (!job) return;
    const updated = await updateHrJob(job.id, data as UpdateJobRequest);
    setJob(updated);
    setIsEditing(false);
  };

  const handleStatusChange = async (newStatus: JobStatus) => {
    if (!job) return;
    const updated = await updateHrJobStatus(job.id, {
      status: newStatus,
      version: job.version,
    });
    setJob(updated);
  };

  const reloadJob = async () => {
    if (!isValidPositiveInt) return;
    setIsLoading(true);
    setError(null);
    setIs404(false);
    setIsForbidden(false);

    try {
      const data = await getHrJobById(Number(rawId));
      setJob(data);
      setIsLoading(false);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 404) {
          setIs404(true);
        } else if (err.status === 403) {
          setIsForbidden(true);
        } else {
          setError(getSafeVietnameseErrorMessage(err, "Không thể tải thông tin tin tuyển dụng. Vui lòng thử lại sau."));
        }
      } else {
        setError("Không thể kết nối đến máy chủ. Vui lòng thử lại sau.");
      }
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: JobStatus) => {
    switch (status) {
      case "DRAFT":
        return <Badge variant="neutral">Bản nháp</Badge>;
      case "OPEN":
        return <Badge variant="success">Đang tuyển</Badge>;
      case "PAUSED":
        return <Badge variant="warning">Tạm dừng</Badge>;
      case "CLOSED":
        return <Badge variant="neutral">Đã đóng</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  if (!isValidPositiveInt || is404) {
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
          message="Bạn không có quyền quản lý hoặc xem chi tiết tin tuyển dụng này."
        />
        <div className="mt-4">
          <Link href="/hr/jobs" className={getButtonClassName({ variant: "secondary", size: "sm" })}>
            Về danh sách tin tuyển dụng
          </Link>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return <LoadingState message="Đang tải thông tin chi tiết tin tuyển dụng..." />;
  }

  if (error) {
    return <ErrorState title="Không thể tải tin tuyển dụng" message={error} onRetry={reloadJob} />;
  }

  if (!job) return null;

  return (
    <div className="space-y-6">
      {/* Breadcrumb Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/hr/jobs"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B6B6B] hover:text-[#B23A2F] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại danh sách tin tuyển dụng
        </Link>

        {!isEditing && job.jobStatus !== "CLOSED" && (
          <Button type="button" variant="secondary" size="sm" onClick={() => setIsEditing(true)} className="gap-1.5">
            <Edit className="h-3.5 w-3.5" />
            Chỉnh sửa tin
          </Button>
        )}
      </div>

      {isEditing ? (
        <div className="space-y-4">
          <div className="border-b border-[#E5E3DC] pb-4">
            <h2 className="font-serif text-xl font-bold text-[#1B1B1B]">Chỉnh sửa tin tuyển dụng #{job.id}</h2>
            <p className="text-xs text-[#6B6B6B]">Phiên bản hiện tại: v{job.version}</p>
          </div>
          <HrJobForm
            key={`${job.id}-${job.version}`}
            initialData={job}
            onSubmit={handleUpdate}
            onCancel={() => setIsEditing(false)}
            onReload={reloadJob}
          />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Header Card */}
          <Card className="border-[#E5E3DC] bg-[#FFFFFF] shadow-sm">
            <CardContent className="p-6 sm:p-8 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1B1B1B]">{job.title}</h1>
                    {getStatusBadge(job.jobStatus)}
                  </div>
                  <div className="flex flex-wrap items-center gap-y-2 gap-x-5 text-xs text-[#6B6B6B]">
                    <span className="flex items-center gap-1">
                      <Tag className="h-3.5 w-3.5" />
                      Mã tin: <strong className="text-[#1B1B1B]">#{job.id}</strong>
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {job.location}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      Hạn nộp: <strong className="text-[#1B1B1B]">{formatDate(job.deadline)}</strong>
                    </span>
                  </div>
                </div>

                {/* Quick Navigation Shortcuts */}
                <div className="flex flex-wrap items-center gap-2 pt-2 sm:pt-0 shrink-0">
                  <Link
                    href={`/hr/jobs/${job.id}/applications`}
                    className={getButtonClassName({ variant: "secondary", size: "sm", className: "gap-1.5 text-xs" })}
                  >
                    <Users className="h-3.5 w-3.5" />
                    Hồ sơ ứng tuyển
                  </Link>
                  <Link
                    href={`/hr/jobs/${job.id}/matches`}
                    className={getButtonClassName({ variant: "secondary", size: "sm", className: "gap-1.5 text-xs" })}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#B23A2F]" />
                    Kết quả khớp
                  </Link>
                </div>
              </div>

              {/* Lifecycle status actions */}
              <div className="border-t border-[#F0EEEA] pt-4">
                <HrJobStatusActions job={job} onStatusChange={handleStatusChange} onReload={reloadJob} />
              </div>
            </CardContent>
          </Card>

          {/* Job Content Sections */}
          <div className="grid grid-cols-1 gap-6">
            {/* Description */}
            <Card className="border-[#E5E3DC] bg-[#FFFFFF] shadow-sm">
              <CardHeader className="border-b border-[#E5E3DC] pb-3">
                <CardTitle className="text-sm font-bold text-[#1B1B1B] flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-[#B23A2F]" />
                  Mô tả công việc
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 text-xs leading-relaxed text-[#3A3A3A] whitespace-pre-line">
                {job.description}
              </CardContent>
            </Card>

            {/* Requirements */}
            <Card className="border-[#E5E3DC] bg-[#FFFFFF] shadow-sm">
              <CardHeader className="border-b border-[#E5E3DC] pb-3">
                <CardTitle className="text-sm font-bold text-[#1B1B1B] flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#3F6B4A]" />
                  Yêu cầu ứng viên
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 text-xs leading-relaxed text-[#3A3A3A] whitespace-pre-line">
                {job.requirements}
              </CardContent>
            </Card>

            {/* Benefits */}
            {job.benefits && (
              <Card className="border-[#E5E3DC] bg-[#FFFFFF] shadow-sm">
                <CardHeader className="border-b border-[#E5E3DC] pb-3">
                  <CardTitle className="text-sm font-bold text-[#1B1B1B] flex items-center gap-2">
                    <Gift className="h-4 w-4 text-[#A8752E]" />
                    Quyền lợi & Chế độ đãi ngộ
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 text-xs leading-relaxed text-[#3A3A3A] whitespace-pre-line">
                  {job.benefits}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function HrJobDetailPage({ params }: HrJobDetailPageProps) {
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
        <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
          {resolvedId === null ? (
            <LoadingState message="Đang tải thông tin chi tiết tin tuyển dụng..." />
          ) : (
            <HrJobDetailContent key={resolvedId} rawId={resolvedId} />
          )}
        </main>
      </div>
    </RoleGuard>
  );
}
