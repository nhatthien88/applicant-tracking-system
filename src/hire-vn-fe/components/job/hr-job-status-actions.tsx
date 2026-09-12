import React, { useState } from "react";
import { JobResponse, JobStatus } from "@/types/job";
import { Button } from "@/components/ui/button";
import { ApiRequestError } from "@/services/api";
import { getSafeVietnameseErrorMessage } from "@/lib/error-utils";
import { Play, Pause, Lock, RotateCcw, AlertCircle, CheckCircle2 } from "lucide-react";

interface HrJobStatusActionsProps {
  job: JobResponse;
  onStatusChange: (newStatus: JobStatus) => Promise<void>;
  onReload?: () => void;
}

export function HrJobStatusActions({ job, onStatusChange, onReload }: HrJobStatusActionsProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [isConflict, setIsConflict] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmStatus, setConfirmStatus] = useState<JobStatus | null>(null);

  const handleActionClick = (targetStatus: JobStatus) => {
    setError(null);
    setIsConflict(false);
    setConfirmStatus(targetStatus);
  };

  const handleConfirm = async () => {
    if (!confirmStatus) return;

    const target = confirmStatus;
    setIsUpdating(true);
    setError(null);
    setIsConflict(false);

    try {
      await onStatusChange(target);
      setConfirmStatus(null);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 409) {
          setIsConflict(true);
        } else {
          setError(
            getSafeVietnameseErrorMessage(err, "Không thể chuyển trạng thái tin tuyển dụng. Vui lòng thử lại sau."),
          );
        }
      } else {
        setError("Không thể kết nối đến máy chủ. Vui lòng thử lại sau.");
      }
    } finally {
      setIsUpdating(false);
    }
  };

  const getStatusLabel = (status: JobStatus) => {
    switch (status) {
      case "DRAFT":
        return "Bản nháp";
      case "OPEN":
        return "Đang tuyển";
      case "PAUSED":
        return "Tạm dừng";
      case "CLOSED":
        return "Đã đóng";
    }
  };

  if (job.jobStatus === "CLOSED") {
    return (
      <div className="rounded-[4px] border border-[#E5E3DC] bg-[#FAF9F6] p-4 text-xs text-[#6B6B6B]">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-[#6B6B6B]" />
          <span>Tin tuyển dụng này đã đóng. Không thể chỉnh sửa hoặc chuyển trạng thái.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 409 Conflict Alert */}
      {isConflict && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[4px] border border-[#EEDCC3] bg-[#FAF4EB] p-4 text-xs text-[#A8752E]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <strong className="font-semibold block text-[#1B1B1B]">Xung đột phiên bản dữ liệu (409)</strong>
              <span>
                Trạng thái tin tuyển dụng đã bị thay đổi ở nơi khác. Vui lòng tải lại dữ liệu mới nhất trước khi thực
                hiện lại.
              </span>
            </div>
          </div>
          {onReload && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setIsConflict(false);
                setConfirmStatus(null);
                onReload();
              }}
              className="shrink-0 gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Tải lại dữ liệu mới nhất
            </Button>
          )}
        </div>
      )}

      {/* General Error Alert */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[4px] border border-[#F3D5D2] bg-[#FDF3F2] p-4 text-xs text-[#8C2E24]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Confirmation Box */}
      {confirmStatus && (
        <div className="rounded-[4px] border border-[#E5E3DC] bg-[#FAF9F6] p-4 text-xs text-[#1B1B1B] space-y-3">
          <div className="flex items-center gap-2 font-semibold text-[#1B1B1B]">
            <AlertCircle className="h-4 w-4 text-[#B23A2F]" />
            <span>Xác nhận chuyển trạng thái sang &quot;{getStatusLabel(confirmStatus)}&quot;?</span>
          </div>
          <p className="text-[#6B6B6B]">
            {confirmStatus === "OPEN" && "Tin tuyển dụng sẽ được hiển thị công khai cho ứng viên ứng tuyển."}
            {confirmStatus === "PAUSED" && "Tin tuyển dụng sẽ tạm dừng tiếp nhận đơn ứng tuyển mới."}
            {confirmStatus === "CLOSED" &&
              "Tin tuyển dụng sẽ bị đóng hoàn toàn và không thể mở lại hoặc chỉnh sửa nội dung."}
          </p>
          <div className="flex items-center gap-2 pt-1">
            <Button variant="primary" size="sm" onClick={handleConfirm} disabled={isUpdating} className="gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isUpdating ? "Đang xử lý..." : "Xác nhận chuyển"}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setConfirmStatus(null)} disabled={isUpdating}>
              Hủy
            </Button>
          </div>
        </div>
      )}

      {/* Action Buttons Row */}
      {!confirmStatus && (
        <div className="flex flex-wrap items-center gap-2.5">
          {job.jobStatus === "DRAFT" && (
            <>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => handleActionClick("OPEN")}
                disabled={isUpdating}
                className="gap-1.5"
              >
                <Play className="h-3.5 w-3.5" />
                Mở tuyển dụng
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => handleActionClick("CLOSED")}
                disabled={isUpdating}
                className="gap-1.5"
              >
                <Lock className="h-3.5 w-3.5" />
                Đóng tin
              </Button>
            </>
          )}

          {job.jobStatus === "OPEN" && (
            <>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => handleActionClick("PAUSED")}
                disabled={isUpdating}
                className="gap-1.5 text-[#A8752E]"
              >
                <Pause className="h-3.5 w-3.5" />
                Tạm dừng nhận đơn
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => handleActionClick("CLOSED")}
                disabled={isUpdating}
                className="gap-1.5"
              >
                <Lock className="h-3.5 w-3.5" />
                Đóng tin
              </Button>
            </>
          )}

          {job.jobStatus === "PAUSED" && (
            <>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => handleActionClick("OPEN")}
                disabled={isUpdating}
                className="gap-1.5"
              >
                <Play className="h-3.5 w-3.5" />
                Mở lại tuyển dụng
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => handleActionClick("CLOSED")}
                disabled={isUpdating}
                className="gap-1.5"
              >
                <Lock className="h-3.5 w-3.5" />
                Đóng tin
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
