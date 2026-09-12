"use client";

import React from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LoadingState, ErrorState } from "@/components/ui/status-display";
import { ResumeReviewForm } from "@/components/resume/resume-review-form";
import { SourceTracePanel } from "@/components/resume/source-trace-panel";
import { ResumeReviewResponse } from "@/types/resume";
import { RotateCw, AlertCircle, Loader2 } from "lucide-react";

interface ApplicationParsedResumeSectionProps {
  jobId: number;
  applicationId: number;
  parsingStatus: string;
  isLoadingParsedResume: boolean;
  parsedResume: ResumeReviewResponse | null;
  parsedResumeError: string | null;
  isParsedResume404: boolean;
  isParsedResume403: boolean;
  onReviewSuccess: (updated: ResumeReviewResponse) => void;
  onReload: () => void;
}

export function ApplicationParsedResumeSection({
  jobId,
  applicationId,
  parsingStatus,
  isLoadingParsedResume,
  parsedResume,
  parsedResumeError,
  isParsedResume404,
  isParsedResume403,
  onReviewSuccess,
  onReload,
}: ApplicationParsedResumeSectionProps) {
  return (
    <div className="space-y-4 pt-2">
      <div className="border-b border-[#E5E3DC] pb-2">
        <h2 className="font-serif text-xl font-bold tracking-normal text-[#1B1B1B]">
          Rà soát & Đối chiếu dữ liệu trích xuất CV
        </h2>
      </div>

      {/* Trạng thái 1: CV đang chờ hoặc đang xử lý AI */}
      {(parsingStatus === "PENDING" || parsingStatus === "PROCESSING") && (
        <Card className="border-[#EEDCC3] bg-[#FAF4EB]">
          <CardContent className="p-6 text-center space-y-2 text-xs">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#A8752E]" />
            <div className="font-bold text-[#A8752E]">Tệp CV đang trong quá trình trích xuất tự động bởi AI</div>
            <p className="text-[#6B6B6B]">
              Vui lòng đợi ít phút trong khi hệ thống phân tích tệp PDF. Sau khi hoàn tất, bạn có thể rà soát và xác
              nhận dữ liệu tại đây.
            </p>
            <div className="pt-2">
              <Button variant="secondary" size="sm" onClick={onReload} className="gap-1.5 text-xs text-[#3A3A3A]">
                <RotateCw className="h-3.5 w-3.5" />
                Làm mới trạng thái
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Trạng thái 2: Trích xuất AI thất bại */}
      {parsingStatus === "FAILED" && (
        <Card className="border-[#EFCBC8] bg-[#F8EDED]">
          <CardContent className="p-6 text-center space-y-2 text-xs">
            <AlertCircle className="mx-auto h-6 w-6 text-[#8C2E24]" />
            <div className="font-bold text-[#8C2E24]">Quá trình trích xuất AI cho tệp CV này thất bại</div>
            <p className="text-[#6B6B6B]">
              Hệ thống không thể trích xuất cấu trúc văn bản từ tệp PDF đính kèm. Không thể tiến hành rà soát dữ liệu tự
              động cho đơn ứng tuyển này.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Trạng thái 3: CV SUCCESS nhưng đang tải parsed resume */}
      {parsingStatus === "SUCCESS" && isLoadingParsedResume && (
        <LoadingState message="Đang tải dữ liệu trích xuất CV và thông tin truy vết nguồn..." />
      )}

      {/* Trạng thái 4: CV SUCCESS nhưng API trả 404 cho parsed resume */}
      {parsingStatus === "SUCCESS" && !isLoadingParsedResume && isParsedResume404 && (
        <Card className="border-[#E5E3DC] bg-[#FFFFFF]">
          <CardContent className="p-6 text-center space-y-2 text-xs text-[#6B6B6B]">
            <AlertCircle className="mx-auto h-6 w-6 text-[#6B6B6B]" />
            <div className="font-bold text-[#1B1B1B]">Chưa có dữ liệu trích xuất cho đơn ứng tuyển này</div>
            <p>Dữ liệu trích xuất cấu trúc chưa sẵn sàng để rà soát.</p>
            <div className="pt-2">
              <Button variant="secondary" size="sm" onClick={onReload} className="gap-1.5 text-xs">
                <RotateCw className="h-3.5 w-3.5" />
                Thử tải lại
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Trạng thái 4.1: CV SUCCESS nhưng API trả 403 cho parsed resume */}
      {parsingStatus === "SUCCESS" && !isLoadingParsedResume && isParsedResume403 && (
        <Card className="border-[#EFCBC8] bg-[#F8EDED]">
          <CardContent className="p-6 text-center space-y-2 text-xs">
            <AlertCircle className="mx-auto h-6 w-6 text-[#8C2E24]" />
            <div className="font-bold text-[#8C2E24]">Không có quyền truy cập dữ liệu trích xuất CV</div>
            <p className="text-[#6B6B6B]">
              Bạn không có quyền xem hoặc chỉnh sửa dữ liệu trích xuất CV của đơn ứng tuyển này.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Trạng thái 5: CV SUCCESS nhưng gặp lỗi tải parsed resume */}
      {parsingStatus === "SUCCESS" && !isLoadingParsedResume && !isParsedResume403 && parsedResumeError && (
        <ErrorState title="Không thể tải dữ liệu trích xuất CV" message={parsedResumeError} onRetry={onReload} />
      )}

      {/* Trạng thái 6: CV SUCCESS và đã tải thành công parsed resume -> Render Form & Source Trace Panel */}
      {parsingStatus === "SUCCESS" && !isLoadingParsedResume && parsedResume && (
        <div className="space-y-4">
          {parsedResume.matchingRecalculationJob &&
            (parsedResume.matchingRecalculationJob.status === "QUEUED" ||
              parsedResume.matchingRecalculationJob.status === "PROCESSING") && (
              <Card className="border-[#D5E4D8] bg-[#EDF3EE]">
                <CardContent className="flex flex-col gap-3 p-4 text-xs sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-2 text-[#3F6B4A]">
                    <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />
                    <div>
                      <p className="font-semibold">CV đã được HR xác nhận. Hệ thống đang cập nhật điểm khớp.</p>
                      <p className="mt-0.5 text-[#52745A]">Kết quả xếp hạng sẽ tự tải lại khi tiến trình hoàn tất.</p>
                    </div>
                  </div>
                  <Link
                    href={`/hr/jobs/${jobId}/matches?recalculationJobId=${parsedResume.matchingRecalculationJob.id}`}
                    className="text-xs font-semibold text-[#3F6B4A] underline underline-offset-2"
                  >
                    Theo dõi kết quả khớp
                  </Link>
                </CardContent>
              </Card>
            )}

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
            <ResumeReviewForm
              key={`${parsedResume.id}-${parsedResume.version}-${parsedResume.reviewStatus}`}
              parsedResume={parsedResume}
              jobId={jobId}
              applicationId={applicationId}
              onSaveSuccess={onReviewSuccess}
              onReloadRequested={onReload}
            />

            <SourceTracePanel extractionResult={parsedResume.extractionResult} />
          </div>
        </div>
      )}
    </div>
  );
}
