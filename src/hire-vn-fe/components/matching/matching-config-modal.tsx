"use client";

import React, { useState } from "react";
import { MatchingConfigResponse, UpdateMatchingConfigRequest } from "@/types/matching";
import { updateMatchingConfig } from "@/services/matching-service";
import { ApiRequestError } from "@/services/api";
import { Button } from "@/components/ui/button";
import { getSafeVietnameseErrorMessage } from "@/lib/error-utils";
import { Sliders, X, AlertTriangle, RotateCw, CheckCircle2, AlertCircle, Percent } from "lucide-react";

interface MatchingConfigModalProps {
  isOpen: boolean;
  config: MatchingConfigResponse | null;
  jobId: number;
  onClose: () => void;
  onSuccess: (updatedConfig: MatchingConfigResponse) => void;
  onReload: () => Promise<void> | void;
}

export function MatchingConfigModal({ isOpen, config, jobId, onClose, onSuccess, onReload }: MatchingConfigModalProps) {
  const [prevConfig, setPrevConfig] = useState(config);
  const [skillsWeight, setSkillsWeight] = useState(config?.skillsWeight ?? 50);
  const [experienceWeight, setExperienceWeight] = useState(config?.experienceWeight ?? 30);
  const [educationWeight, setEducationWeight] = useState(config?.educationWeight ?? 20);
  const [strongThreshold, setStrongThreshold] = useState(config?.strongThreshold ?? 80);
  const [potentialThreshold, setPotentialThreshold] = useState(config?.potentialThreshold ?? 60);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReloading, setIsReloading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isConflict409, setIsConflict409] = useState(false);

  // Sync state when config changes (React recommended prop-adjustment pattern)
  if (config !== prevConfig) {
    setPrevConfig(config);
    if (config) {
      setSkillsWeight(config.skillsWeight);
      setExperienceWeight(config.experienceWeight);
      setEducationWeight(config.educationWeight);
      setStrongThreshold(config.strongThreshold);
      setPotentialThreshold(config.potentialThreshold);
      setFormError(null);
      setIsConflict409(false);
    }
  }

  if (!isOpen || !config) return null;

  const totalWeight = skillsWeight + experienceWeight + educationWeight;
  const isWeightSumValid = totalWeight === 100;
  const isThresholdValid = strongThreshold >= potentialThreshold;
  const isFormValid = isWeightSumValid && isThresholdValid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid || isSubmitting) return;

    setIsSubmitting(true);
    setFormError(null);
    setIsConflict409(false);

    try {
      const payload: UpdateMatchingConfigRequest = {
        version: config.version,
        skillsWeight,
        experienceWeight,
        educationWeight,
        strongThreshold,
        potentialThreshold,
      };

      const result = await updateMatchingConfig(jobId, payload);
      setIsSubmitting(false);
      onSuccess(result);
      onClose();
    } catch (err) {
      setIsSubmitting(false);
      if (err instanceof ApiRequestError) {
        if (err.status === 409) {
          setIsConflict409(true);
          setFormError("Dữ liệu cấu hình đã được cập nhật ở nơi khác. Vui lòng tải lại trước khi lưu.");
        } else {
          setFormError(
            getSafeVietnameseErrorMessage(err, "Không thể cập nhật cấu hình matching. Vui lòng thử lại sau."),
          );
        }
      } else {
        setFormError("Không thể kết nối đến máy chủ. Vui lòng thử lại sau.");
      }
    }
  };

  const handleReload = async () => {
    setIsReloading(true);
    setFormError(null);
    try {
      await onReload();
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setFormError(getSafeVietnameseErrorMessage(err, "Không thể tải lại dữ liệu mới nhất. Vui lòng thử lại."));
      } else {
        setFormError("Không thể kết nối đến máy chủ khi tải lại dữ liệu. Vui lòng thử lại.");
      }
      setIsConflict409(true);
    } finally {
      setIsReloading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="matching-config-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] shadow-lg transition-all">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E3DC] px-6 py-4">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-[#B23A2F]" />
            <h2 id="matching-config-modal-title" className="font-serif text-lg font-bold text-[#1B1B1B]">
              Cấu hình trọng số Matching
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Đóng"
            className="rounded p-1 text-[#6B6B6B] hover:bg-[#F0EEEA] hover:text-[#1B1B1B] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Conflict 409 Banner */}
          {isConflict409 && (
            <div className="rounded border border-[#ECC8C4] bg-[#F8EDED] p-3 text-xs text-[#8C2E24] space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#8C2E24] mt-0.5" />
                <span>{formError}</span>
              </div>
              <div className="pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleReload}
                  disabled={isReloading}
                  className="gap-1.5 text-xs text-[#8C2E24] border-[#ECC8C4] bg-[#FFFFFF]"
                >
                  <RotateCw className={`h-3 w-3 ${isReloading ? "animate-spin" : ""}`} />
                  Tải lại dữ liệu mới nhất
                </Button>
              </div>
            </div>
          )}

          {/* General Error Banner */}
          {!isConflict409 && formError && (
            <div className="rounded border border-[#ECC8C4] bg-[#F8EDED] p-3 text-xs text-[#8C2E24] flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-[#8C2E24]" />
              <span>{formError}</span>
            </div>
          )}

          {/* Weights Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#1B1B1B] uppercase tracking-wider">
                Trọng số thành phần (Tổng phải bằng 100%)
              </span>
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold ${
                  isWeightSumValid ? "text-[#3F6B4A]" : "text-[#8C2E24]"
                }`}
              >
                {isWeightSumValid ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Tổng: 100%
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-3.5 w-3.5" />
                    Tổng: {totalWeight}% (
                    {totalWeight > 100 ? `Thừa ${totalWeight - 100}%` : `Thiếu ${100 - totalWeight}%`})
                  </>
                )}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Skills Weight */}
              <div className="space-y-1.5">
                <label htmlFor="skillsWeight" className="block text-xs font-medium text-[#3A3A3A]">
                  Kỹ năng (%)
                </label>
                <div className="relative">
                  <input
                    id="skillsWeight"
                    type="number"
                    min="0"
                    max="100"
                    value={skillsWeight}
                    onChange={(e) => setSkillsWeight(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                    className="w-full rounded border border-[#DFDCD5] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#1B1B1B] focus:border-[#B23A2F] focus:outline-none"
                    disabled={isSubmitting}
                  />
                  <Percent className="absolute right-2.5 top-2 h-3.5 w-3.5 text-[#6B6B6B] pointer-events-none" />
                </div>
              </div>

              {/* Experience Weight */}
              <div className="space-y-1.5">
                <label htmlFor="experienceWeight" className="block text-xs font-medium text-[#3A3A3A]">
                  Kinh nghiệm (%)
                </label>
                <div className="relative">
                  <input
                    id="experienceWeight"
                    type="number"
                    min="0"
                    max="100"
                    value={experienceWeight}
                    onChange={(e) => setExperienceWeight(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                    className="w-full rounded border border-[#DFDCD5] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#1B1B1B] focus:border-[#B23A2F] focus:outline-none"
                    disabled={isSubmitting}
                  />
                  <Percent className="absolute right-2.5 top-2 h-3.5 w-3.5 text-[#6B6B6B] pointer-events-none" />
                </div>
              </div>

              {/* Education Weight */}
              <div className="space-y-1.5">
                <label htmlFor="educationWeight" className="block text-xs font-medium text-[#3A3A3A]">
                  Học vấn (%)
                </label>
                <div className="relative">
                  <input
                    id="educationWeight"
                    type="number"
                    min="0"
                    max="100"
                    value={educationWeight}
                    onChange={(e) => setEducationWeight(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                    className="w-full rounded border border-[#DFDCD5] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#1B1B1B] focus:border-[#B23A2F] focus:outline-none"
                    disabled={isSubmitting}
                  />
                  <Percent className="absolute right-2.5 top-2 h-3.5 w-3.5 text-[#6B6B6B] pointer-events-none" />
                </div>
              </div>
            </div>
          </div>

          {/* Thresholds Section */}
          <div className="space-y-3 border-t border-[#F0EEEA] pt-4">
            <span className="text-xs font-bold text-[#1B1B1B] uppercase tracking-wider block">
              Ngưỡng phân loại ứng viên (%)
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Strong Threshold */}
              <div className="space-y-1.5">
                <label htmlFor="strongThreshold" className="block text-xs font-medium text-[#3A3A3A]">
                  Ngưỡng khớp mạnh (≥ %)
                </label>
                <div className="relative">
                  <input
                    id="strongThreshold"
                    type="number"
                    min="0"
                    max="100"
                    value={strongThreshold}
                    onChange={(e) => setStrongThreshold(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                    className="w-full rounded border border-[#DFDCD5] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#1B1B1B] focus:border-[#B23A2F] focus:outline-none"
                    disabled={isSubmitting}
                  />
                  <Percent className="absolute right-2.5 top-2 h-3.5 w-3.5 text-[#6B6B6B] pointer-events-none" />
                </div>
                <p className="text-[11px] text-[#6B6B6B]">Ứng viên đạt từ ngưỡng này sẽ được đánh dấu Khớp mạnh</p>
              </div>

              {/* Potential Threshold */}
              <div className="space-y-1.5">
                <label htmlFor="potentialThreshold" className="block text-xs font-medium text-[#3A3A3A]">
                  Ngưỡng tiềm năng (≥ %)
                </label>
                <div className="relative">
                  <input
                    id="potentialThreshold"
                    type="number"
                    min="0"
                    max="100"
                    value={potentialThreshold}
                    onChange={(e) => setPotentialThreshold(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                    className="w-full rounded border border-[#DFDCD5] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#1B1B1B] focus:border-[#B23A2F] focus:outline-none"
                    disabled={isSubmitting}
                  />
                  <Percent className="absolute right-2.5 top-2 h-3.5 w-3.5 text-[#6B6B6B] pointer-events-none" />
                </div>
                <p className="text-[11px] text-[#6B6B6B]">Ứng viên dưới ngưỡng này sẽ xếp loại Chưa phù hợp</p>
              </div>
            </div>

            {!isThresholdValid && (
              <p className="text-xs text-[#8C2E24] flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                Ngưỡng khớp mạnh phải lớn hơn hoặc bằng ngưỡng tiềm năng.
              </p>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 border-t border-[#E5E3DC] pt-4">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onClose}
              disabled={isSubmitting}
              className="text-xs"
            >
              Hủy bỏ
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={!isFormValid || isSubmitting || isConflict409}
              className="text-xs"
            >
              {isSubmitting ? "Đang lưu cấu hình..." : "Lưu cấu hình"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
