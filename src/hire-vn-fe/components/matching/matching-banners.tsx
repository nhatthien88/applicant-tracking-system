import React from "react";
import { MatchingConfigResponse } from "@/types/matching";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RotateCw, CheckCircle2 } from "lucide-react";

interface MatchingBannersProps {
  hasConcurrentJob409: boolean;
  isRecalculating: boolean;
  recalculationError: string | null;
  recalculateSuccessMessage: string | null;
  onRefresh: () => void;
}

export function MatchingBanners({
  hasConcurrentJob409,
  isRecalculating,
  recalculationError,
  recalculateSuccessMessage,
  onRefresh,
}: MatchingBannersProps) {
  return (
    <div className="space-y-3">
      {/* Concurrent 409 Job Banner */}
      {hasConcurrentJob409 && (
        <div className="rounded-lg border border-[#EEDCC3] bg-[#FAF4EB] p-4 text-xs text-[#A8752E] space-y-2">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#A8752E] mt-0.5" />
            <div>
              <strong className="block font-semibold">Đang có một tiến trình tính lại điểm khớp chạy trong nền</strong>
              <span>
                Quá trình tính điểm khớp cho tin tuyển dụng này đang được thực hiện ở một phiên khác. Vui lòng làm mới
                danh sách hoặc thử lại sau.
              </span>
            </div>
          </div>
          <div className="pt-1">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onRefresh}
              className="gap-1.5 text-xs text-[#A8752E] border-[#EEDCC3] bg-[#FFFFFF]"
            >
              <RotateCw className="h-3 w-3" />
              Làm mới danh sách
            </Button>
          </div>
        </div>
      )}

      {/* Recalculating in Progress Banner */}
      {isRecalculating && (
        <div className="rounded-lg border border-[#D5E4D8] bg-[#EDF3EE] p-4 text-xs text-[#3F6B4A] flex items-center justify-between gap-3 animate-pulse">
          <div className="flex items-center gap-2">
            <RotateCw className="h-4 w-4 animate-spin text-[#3F6B4A]" />
            <span>Đang thực hiện tính toán và xếp hạng điểm khớp ứng viên trong nền...</span>
          </div>
        </div>
      )}

      {/* Recalculate Error Banner */}
      {recalculationError && (
        <div className="rounded-lg border border-[#ECC8C4] bg-[#F8EDED] p-3 text-xs text-[#8C2E24] flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 text-[#8C2E24]" />
          <span>{recalculationError}</span>
        </div>
      )}

      {/* Recalculate Success Banner */}
      {recalculateSuccessMessage && (
        <div className="rounded-lg border border-[#D5E4D8] bg-[#EDF3EE] p-3 text-xs text-[#3F6B4A] flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#3F6B4A]" />
          <span>{recalculateSuccessMessage}</span>
        </div>
      )}
    </div>
  );
}

interface MatchingConfigSummaryBarProps {
  config: MatchingConfigResponse | null;
}

export function MatchingConfigSummaryBar({ config }: MatchingConfigSummaryBarProps) {
  if (!config) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-4 rounded border border-[#E5E3DC] bg-[#FFFFFF] px-4 py-2.5 text-xs text-[#6B6B6B]">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="font-semibold text-[#1B1B1B]">Trọng số áp dụng:</span>
        <span>
          Kỹ năng: <strong className="text-[#1B1B1B]">{config.skillsWeight}%</strong>
        </span>
        <span>
          Kinh nghiệm: <strong className="text-[#1B1B1B]">{config.experienceWeight}%</strong>
        </span>
        <span>
          Học vấn: <strong className="text-[#1B1B1B]">{config.educationWeight}%</strong>
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span>
          Ngưỡng mạnh: <strong className="text-[#3F6B4A]">≥ {config.strongThreshold}%</strong>
        </span>
        <span>
          Ngưỡng tiềm năng: <strong className="text-[#A8752E]">≥ {config.potentialThreshold}%</strong>
        </span>
      </div>
    </div>
  );
}
