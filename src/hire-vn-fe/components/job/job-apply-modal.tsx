"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { JobResponse } from "@/types/job";
import { ResumeResponse, ParsingStatus } from "@/types/resume";
import { getResumes } from "@/services/resume-service";
import { applyCandidateJob } from "@/services/application-service";
import { ApiRequestError } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LoadingState } from "@/components/ui/status-display";
import { formatDate, formatFileSize } from "@/lib/date-utils";
import { getSafeVietnameseErrorMessage } from "@/lib/error-utils";
import { FileText, AlertCircle, CheckCircle2, X, Upload, Send, Loader2, FileCheck } from "lucide-react";

interface JobApplyModalProps {
  job: JobResponse;
  isOpen: boolean;
  onClose: () => void;
  onApplySuccess?: () => void;
}

function getStatusBadge(status: ParsingStatus) {
  switch (status) {
    case "PENDING":
      return <Badge variant="neutral">Đang chờ xử lý</Badge>;
    case "PROCESSING":
      return (
        <Badge variant="warning" className="gap-1">
          <Loader2 className="h-3 w-3 animate-spin" />
          Đang trích xuất
        </Badge>
      );
    case "SUCCESS":
      return <Badge variant="success">Đã trích xuất</Badge>;
    case "FAILED":
      return <Badge variant="error">Trích xuất thất bại</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
}

function JobApplyDialog({ job, onClose, onApplySuccess }: Omit<JobApplyModalProps, "isOpen">) {
  const [resumes, setResumes] = useState<ResumeResponse[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<number | null>(null);
  const [isLoadingResumes, setIsLoadingResumes] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const modalRef = useRef<HTMLDivElement>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    previousActiveElementRef.current = document.activeElement as HTMLElement | null;
    modalRef.current?.focus();

    return () => {
      if (previousActiveElementRef.current && typeof previousActiveElementRef.current.focus === "function") {
        previousActiveElementRef.current.focus();
      }
    };
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
        return;
      }

      if (e.key === "Tab" && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey && document.activeElement === firstElement) {
          e.preventDefault();
          lastElement.focus();
        } else if (!e.shiftKey && document.activeElement === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    },
    [onClose],
  );

  useEffect(() => {
    let isSubscribed = true;
    const controller = new AbortController();

    getResumes(controller.signal)
      .then((response) => {
        if (!isSubscribed) return;
        setResumes(response.data);
        if (response.data.length > 0) {
          setSelectedResumeId(response.data[0].id);
        }
        setIsLoadingResumes(false);
      })
      .catch((err) => {
        if (!isSubscribed) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (err instanceof Error && err.name === "AbortError") return;
        setError("Không thể tải danh sách CV của bạn. Vui lòng kiểm tra lại kết nối.");
        setIsLoadingResumes(false);
      });

    return () => {
      isSubscribed = false;
      controller.abort();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResumeId || isSubmitting) return;

    setIsSubmitting(true);
    setError(null);

    try {
      await applyCandidateJob(job.id, { resumeId: selectedResumeId });
      setIsSuccess(true);
      onApplySuccess?.();
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 409) {
          setError("Bạn đã nộp đơn ứng tuyển cho vị trí này trước đó.");
        } else if (err.status === 400) {
          setError("Vị trí tuyển dụng đã đóng hoặc không còn nhận hồ sơ.");
        } else if (err.status === 404) {
          setError("Hồ sơ CV đã chọn không tồn tại hoặc đã bị xóa.");
        } else if (err.status === 403) {
          setError("Tài khoản của bạn đã bị khóa hoặc không có quyền ứng tuyển.");
        } else {
          setError(getSafeVietnameseErrorMessage(err, "Đã có lỗi xảy ra khi nộp hồ sơ. Vui lòng thử lại sau."));
        }
      } else {
        setError("Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại mạng.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="apply-modal-title"
      tabIndex={-1}
      ref={modalRef}
      onKeyDown={handleKeyDown}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs focus:outline-none"
    >
      <div className="relative w-full max-w-lg rounded-[4px] border border-[#E5E3DC] bg-[#FFFFFF] shadow-lg">
        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-[#E5E3DC] p-5">
          <div>
            <h2 id="apply-modal-title" className="font-serif text-lg font-bold text-[#1B1B1B]">
              Ứng tuyển vị trí
            </h2>
            <p className="mt-0.5 text-xs text-[#6B6B6B]">
              {job.title} — {job.location || "Toàn quốc"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[4px] p-1 text-[#6B6B6B] hover:bg-[#F0EEEA] hover:text-[#1B1B1B] focus:outline-none"
            aria-label="Đóng hộp thoại"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {isSuccess ? (
            <div className="text-center py-4 space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[4px] bg-[#EDF3EE] text-[#3F6B4A]">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div>
                <h3 className="font-serif text-base font-bold text-[#1B1B1B]">Nộp hồ sơ thành công!</h3>
                <p className="mt-1.5 text-xs text-[#6B6B6B] leading-relaxed max-w-sm mx-auto">
                  Hồ sơ của bạn đã được gửi đến nhà tuyển dụng. Bạn có thể theo dõi tiến độ xét duyệt trong mục Đơn ứng
                  tuyển.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
                <Link href="/candidate/applications" className="w-full sm:w-auto">
                  <Button variant="primary" size="sm" className="w-full">
                    Xem danh sách đơn ứng tuyển
                  </Button>
                </Link>
                <Button variant="secondary" size="sm" onClick={onClose} className="w-full sm:w-auto">
                  Đóng
                </Button>
              </div>
            </div>
          ) : isLoadingResumes ? (
            <LoadingState message="Đang tải danh sách CV của bạn..." className="min-h-[160px]" />
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-[4px] border border-[#EFCBC8] bg-[#F8EDED] p-3 text-xs text-[#8C2E24]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {resumes.length === 0 ? (
                <div className="rounded-[4px] border border-dashed border-[#E5E3DC] bg-[#FAF9F6] p-6 text-center">
                  <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-[4px] bg-[#F0EEEA] text-[#6B6B6B]">
                    <FileCheck className="h-5 w-5" />
                  </div>
                  <h4 className="mt-3 font-serif text-sm font-bold text-[#1B1B1B]">Bạn chưa có hồ sơ CV nào</h4>
                  <p className="mt-1 text-xs text-[#6B6B6B] leading-relaxed">
                    Vui lòng tải lên CV định dạng PDF trước khi nộp đơn ứng tuyển cho vị trí này.
                  </p>
                  <div className="mt-4">
                    <Link href="/candidate/resumes">
                      <Button variant="primary" size="sm" className="gap-1.5">
                        <Upload className="h-3.5 w-3.5" />
                        Tải CV lên ngay
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-[#1B1B1B] mb-2">
                    Chọn bản CV để nộp <span className="text-[#8C2E24]">*</span>
                  </label>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {resumes.map((resume) => {
                      const isSelected = selectedResumeId === resume.id;
                      return (
                        <label
                          key={resume.id}
                          className={`flex items-center justify-between p-3 rounded-[4px] border cursor-pointer transition-colors ${
                            isSelected
                              ? "border-[#B23A2F] bg-[#FAF4EB]/50 ring-1 ring-[#B23A2F]"
                              : "border-[#E5E3DC] bg-[#FFFFFF] hover:bg-[#F7F6F2]"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <input
                              type="radio"
                              name="selectedResume"
                              value={resume.id}
                              checked={isSelected}
                              onChange={() => setSelectedResumeId(resume.id)}
                              className="h-4 w-4 text-[#B23A2F] focus:ring-[#B23A2F] accent-[#B23A2F]"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <FileText className="h-3.5 w-3.5 shrink-0 text-[#B23A2F]" />
                                <span className="text-xs font-medium text-[#1B1B1B] truncate max-w-[200px] sm:max-w-[260px]">
                                  {resume.fileName}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#6B6B6B] mt-0.5">
                                {formatDate(resume.createdAt)} • {formatFileSize(resume.fileSize)}
                              </div>
                            </div>
                          </div>
                          <div className="shrink-0 ml-2">{getStatusBadge(resume.parsingStatus)}</div>
                        </label>
                      );
                    })}
                  </div>
                  <div className="mt-2 text-right">
                    <Link
                      href="/candidate/resumes"
                      className="text-[11px] font-medium text-[#B23A2F] hover:underline inline-flex items-center gap-1"
                    >
                      <Upload className="h-3 w-3" />
                      Quản lý & tải thêm CV khác
                    </Link>
                  </div>
                </div>
              )}

              {resumes.length > 0 && (
                <div className="flex items-center justify-end gap-2 border-t border-[#E5E3DC] pt-4 mt-6">
                  <Button type="button" variant="ghost" size="sm" onClick={onClose} disabled={isSubmitting}>
                    Hủy
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={!selectedResumeId || isSubmitting}
                    isLoading={isSubmitting}
                    className="gap-1.5"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {isSubmitting ? "Đang gửi hồ sơ..." : "Xác nhận nộp đơn"}
                  </Button>
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function JobApplyModal({ job, isOpen, onClose, onApplySuccess }: JobApplyModalProps) {
  if (!isOpen) return null;
  return <JobApplyDialog job={job} onClose={onClose} onApplySuccess={onApplySuccess} />;
}
