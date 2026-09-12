"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ApplicationStatus } from "@/types/application";
import { updateHrApplicationStatus } from "@/services/application-service";
import { ApiRequestError } from "@/services/api";
import { CheckSquare, CheckCircle, XCircle, AlertTriangle, AlertCircle, Loader2 } from "lucide-react";

interface ApplicationDecisionPanelProps {
  jobId: number;
  applicationId: number;
  currentStatus: ApplicationStatus;
  isResumeReviewed: boolean;
  onStatusUpdated: (newStatus: ApplicationStatus) => void;
}

function mapDecisionErrorMessage(err: unknown): string {
  if (err instanceof ApiRequestError) {
    const code = err.code?.toUpperCase() || "";
    const msg = (err.message || "").toLowerCase();

    if (code === "UNREVIEWED_RESUME" || msg.includes("must be reviewed") || msg.includes("parsed resume")) {
      return "Hồ sơ CV phải được HR xác nhận rà soát trước khi đưa ra quyết định tuyển dụng.";
    }
    if (
      code === "INVALID_STATUS_TRANSITION" ||
      msg.includes("status transition") ||
      msg.includes("invalid transition")
    ) {
      return "Chuyển đổi trạng thái đơn ứng tuyển không hợp lệ.";
    }
    if (err.status === 403 || code === "FORBIDDEN") {
      return "Bạn không có quyền cập nhật trạng thái đơn ứng tuyển này.";
    }
    if (err.status === 404 || code === "NOT_FOUND") {
      return "Không tìm thấy đơn ứng tuyển hoặc tin tuyển dụng tương ứng.";
    }
    // If the error message already has Vietnamese content or custom message
    if (err.message && /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(err.message)) {
      return err.message;
    }
    return "Không thể cập nhật trạng thái đơn ứng tuyển. Vui lòng thử lại sau.";
  }
  return "Không thể kết nối đến máy chủ. Vui lòng thử lại sau.";
}

export function ApplicationDecisionPanel({
  jobId,
  applicationId,
  currentStatus,
  isResumeReviewed,
  onStatusUpdated,
}: ApplicationDecisionPanelProps) {
  const [pendingDecision, setPendingDecision] = useState<ApplicationStatus | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleConfirmDecision = async () => {
    if (!pendingDecision || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const updatedStatus = await updateHrApplicationStatus(jobId, applicationId, pendingDecision);
      setPendingDecision(null);
      setIsSubmitting(false);
      onStatusUpdated(updatedStatus);
    } catch (err) {
      setIsSubmitting(false);
      setErrorMessage(mapDecisionErrorMessage(err));
    }
  };

  const handleCancelModal = () => {
    if (isSubmitting) return;
    setPendingDecision(null);
    setErrorMessage(null);
  };

  return (
    <Card className="border-[#E5E3DC] bg-[#FFFFFF] shadow-sm">
      <CardHeader className="border-b border-[#E5E3DC] pb-3">
        <CardTitle className="text-sm font-bold text-[#1B1B1B] flex items-center gap-2">
          <CheckSquare className="h-4 w-4 text-[#B23A2F]" />
          Quyết định tuyển dụng
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6 space-y-4">
        {/* Trường hợp đơn đang PENDING: Hiển thị 2 nút quyết định theo UX policy MVP */}
        {currentStatus === "PENDING" && (
          <div className="space-y-4">
            {/* Cảnh báo khi CV chưa được HR xác nhận rà soát */}
            {!isResumeReviewed && (
              <div className="flex items-start gap-2.5 rounded-[4px] border border-[#EEDCC3] bg-[#FAF4EB] p-3 text-xs text-[#A8752E]">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <p>
                  Hồ sơ CV chưa được HR xác nhận rà soát dữ liệu AI. Vui lòng hoàn tất rà soát CV bên dưới trước khi đưa
                  ra quyết định tuyển dụng.
                </p>
              </div>
            )}

            {errorMessage && !pendingDecision && (
              <div className="flex items-start gap-2.5 rounded-[4px] border border-[#EFCBC8] bg-[#F8EDED] p-3 text-xs text-[#8C2E24]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <p>{errorMessage}</p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={() => {
                  setErrorMessage(null);
                  setPendingDecision("ACCEPTED");
                }}
                disabled={!isResumeReviewed || isSubmitting}
                className="gap-2 bg-[#3F6B4A] hover:bg-[#34593E] text-white border-none shadow-none text-xs"
              >
                <CheckCircle className="h-4 w-4" />
                Chấp nhận hồ sơ
              </Button>

              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => {
                  setErrorMessage(null);
                  setPendingDecision("REJECTED");
                }}
                disabled={!isResumeReviewed || isSubmitting}
                className="gap-2 border-[#8C2E24] text-[#8C2E24] hover:bg-[#F8EDED] text-xs"
              >
                <XCircle className="h-4 w-4" />
                Từ chối hồ sơ
              </Button>
            </div>
          </div>
        )}

        {/* Trường hợp đơn đã ACCEPTED: Khóa thao tác theo UX policy MVP */}
        {currentStatus === "ACCEPTED" && (
          <div className="flex items-center gap-3 rounded-[4px] border border-[#D5E3D8] bg-[#EDF3EE] p-4 text-xs text-[#3F6B4A]">
            <CheckCircle className="h-5 w-5 shrink-0" />
            <div>
              <span className="font-bold text-sm block">Đơn ứng tuyển đã được chấp nhận</span>
              <span className="text-[#3F6B4A]/90">
                Quyết định tuyển dụng đã được lưu vào hệ thống và lịch sử trạng thái.
              </span>
            </div>
          </div>
        )}

        {/* Trường hợp đơn đã REJECTED: Khóa thao tác theo UX policy MVP */}
        {currentStatus === "REJECTED" && (
          <div className="flex items-center gap-3 rounded-[4px] border border-[#EFCBC8] bg-[#F8EDED] p-4 text-xs text-[#8C2E24]">
            <XCircle className="h-5 w-5 shrink-0" />
            <div>
              <span className="font-bold text-sm block">Đơn ứng tuyển đã bị từ chối</span>
              <span className="text-[#8C2E24]/90">
                Quyết định tuyển dụng đã được lưu vào hệ thống và lịch sử trạng thái.
              </span>
            </div>
          </div>
        )}

        {/* Confirmation Modal */}
        {pendingDecision && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="decision-modal-title"
          >
            <div className="w-full max-w-md rounded-[8px] border border-[#E5E3DC] bg-[#FFFFFF] p-6 shadow-xl space-y-4">
              <div className="flex items-center gap-2.5">
                {pendingDecision === "ACCEPTED" ? (
                  <CheckCircle className="h-5 w-5 text-[#3F6B4A]" />
                ) : (
                  <XCircle className="h-5 w-5 text-[#8C2E24]" />
                )}
                <h3 id="decision-modal-title" className="font-serif text-base font-bold text-[#1B1B1B]">
                  Xác nhận quyết định tuyển dụng
                </h3>
              </div>

              <p className="text-xs text-[#3A3A3A] leading-relaxed">
                {pendingDecision === "ACCEPTED" ? (
                  <>
                    Bạn có chắc chắn muốn <strong className="text-[#3F6B4A]">CHẤP NHẬN</strong> đơn ứng tuyển này? Trạng
                    thái xét duyệt sẽ được cập nhật và ghi nhận vào lịch sử của hệ thống.
                  </>
                ) : (
                  <>
                    Bạn có chắc chắn muốn <strong className="text-[#8C2E24]">TỪ CHỐI</strong> đơn ứng tuyển này? Trạng
                    thái xét duyệt sẽ được cập nhật và ghi nhận vào lịch sử của hệ thống.
                  </>
                )}
              </p>

              {errorMessage && (
                <div className="flex items-start gap-2 rounded-[4px] border border-[#EFCBC8] bg-[#F8EDED] p-2.5 text-xs text-[#8C2E24]">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <p>{errorMessage}</p>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleCancelModal}
                  disabled={isSubmitting}
                  className="text-xs text-[#3A3A3A]"
                >
                  Hủy bỏ
                </Button>

                <Button
                  type="button"
                  variant={pendingDecision === "ACCEPTED" ? "primary" : "outline"}
                  size="sm"
                  onClick={handleConfirmDecision}
                  disabled={isSubmitting}
                  className={
                    pendingDecision === "ACCEPTED"
                      ? "gap-1.5 bg-[#3F6B4A] hover:bg-[#34593E] text-white border-none text-xs"
                      : "gap-1.5 border-[#8C2E24] text-[#8C2E24] hover:bg-[#F8EDED] text-xs"
                  }
                >
                  {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {isSubmitting ? "Đang xử lý..." : "Xác nhận quyết định"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
