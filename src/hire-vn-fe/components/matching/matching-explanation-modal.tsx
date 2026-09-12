"use client";

import React from "react";
import Link from "next/link";
import { MatchResultResponse } from "@/types/matching";
import { MatchingScoreBadge } from "./matching-score-badge";
import { Button, getButtonClassName } from "@/components/ui/button";
import {
  Sparkles,
  X,
  CheckCircle2,
  AlertCircle,
  FileText,
  ExternalLink,
  BrainCircuit,
  GraduationCap,
  Briefcase,
  Layers,
} from "lucide-react";

interface MatchingExplanationModalProps {
  isOpen: boolean;
  match: MatchResultResponse | null;
  jobId: number;
  onClose: () => void;
}

const EXPLANATION_KEY_LABELS: Record<string, string> = {
  semanticSimilarityScore: "Độ tương đồng ngữ nghĩa AI",
  scoringVersion: "Phiên bản thuật toán",
  skillsFallbackToSemantic: "Kỹ năng: sử dụng đối sánh ngữ nghĩa",
  experienceFallbackToSemantic: "Kinh nghiệm: sử dụng đối sánh ngữ nghĩa",
  educationFallbackToSemantic: "Học vấn: sử dụng đối sánh ngữ nghĩa",
  requiredExperienceYears: "Số năm kinh nghiệm yêu cầu",
  candidateExperienceYears: "Số năm kinh nghiệm ứng viên",
  requiredEducationLevel: "Trình độ học vấn yêu cầu",
  candidateEducationLevel: "Trình độ học vấn ứng viên",
  reviewedResumeRequired: "Yêu cầu CV đã được HR xác nhận",
  automaticDecisionMade: "Quyết định tự động bởi hệ thống",
};

export function MatchingExplanationModal({ isOpen, match, jobId, onClose }: MatchingExplanationModalProps) {
  if (!isOpen || !match) return null;

  const candidateDisplayName = match.candidateFullName || `Ứng viên #${match.candidateId}`;

  // Format value safely for display
  const formatValue = (val: unknown): React.ReactNode => {
    if (typeof val === "boolean") {
      return val ? (
        <span className="inline-flex items-center gap-1 text-[#3F6B4A] font-medium">
          <CheckCircle2 className="h-3 w-3" /> Có
        </span>
      ) : (
        <span className="text-[#6B6B6B]">Không</span>
      );
    }
    if (typeof val === "number") {
      if (val >= 0 && val <= 1 && !Number.isInteger(val)) {
        return <span className="font-semibold text-[#1B1B1B]">{(val * 100).toFixed(1)}%</span>;
      }
      return <span className="font-semibold text-[#1B1B1B]">{val}</span>;
    }
    if (val === null || val === undefined) {
      return <span className="text-[#6B6B6B] italic">Không có dữ liệu</span>;
    }
    if (typeof val === "object") {
      return <span className="text-[#6B6B6B]">{JSON.stringify(val)}</span>;
    }
    return <span className="text-[#1B1B1B]">{String(val)}</span>;
  };

  const explanationEntries = Object.entries(match.explanation || {});

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="matching-explanation-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] shadow-lg transition-all">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E5E3DC] bg-[#FFFFFF] px-6 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#B23A2F]" />
            <div>
              <h2 id="matching-explanation-modal-title" className="font-serif text-lg font-bold text-[#1B1B1B]">
                Giải thích điểm khớp hồ sơ
              </h2>
              <p className="text-xs text-[#6B6B6B]">
                {candidateDisplayName} · Đơn ứng tuyển #{match.applicationId}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded p-1 text-[#6B6B6B] hover:bg-[#F0EEEA] hover:text-[#1B1B1B] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6">
          {/* Score Overview Cards */}
          <div className="rounded-lg border border-[#E5E3DC] bg-[#F7F6F2] p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs text-[#6B6B6B] font-medium block">Điểm phù hợp tổng thể</span>
                <div className="mt-1">
                  <MatchingScoreBadge score={match.overallScore} category={match.matchCategory} />
                </div>
              </div>

              <div className="flex items-center gap-4 text-xs">
                <div className="text-right">
                  <span className="text-[#6B6B6B] block">Hạng</span>
                  <strong className="font-serif text-base text-[#1B1B1B]">#{match.rank}</strong>
                </div>
              </div>
            </div>

            {/* Component Scores */}
            <div className="grid grid-cols-3 gap-3 border-t border-[#DFDCD5] pt-3">
              <div className="rounded border border-[#E5E3DC] bg-[#FFFFFF] p-2.5 text-center">
                <div className="flex items-center justify-center gap-1 text-[11px] text-[#6B6B6B]">
                  <Layers className="h-3 w-3 text-[#B23A2F]" />
                  <span>Kỹ năng</span>
                </div>
                <div className="mt-1 text-sm font-bold text-[#1B1B1B]">{Math.round(match.skillsScore)}%</div>
              </div>

              <div className="rounded border border-[#E5E3DC] bg-[#FFFFFF] p-2.5 text-center">
                <div className="flex items-center justify-center gap-1 text-[11px] text-[#6B6B6B]">
                  <Briefcase className="h-3 w-3 text-[#A8752E]" />
                  <span>Kinh nghiệm</span>
                </div>
                <div className="mt-1 text-sm font-bold text-[#1B1B1B]">{Math.round(match.experienceScore)}%</div>
              </div>

              <div className="rounded border border-[#E5E3DC] bg-[#FFFFFF] p-2.5 text-center">
                <div className="flex items-center justify-center gap-1 text-[11px] text-[#6B6B6B]">
                  <GraduationCap className="h-3 w-3 text-[#3F6B4A]" />
                  <span>Học vấn</span>
                </div>
                <div className="mt-1 text-sm font-bold text-[#1B1B1B]">{Math.round(match.educationScore)}%</div>
              </div>
            </div>
          </div>

          {/* Matched & Missing Skills */}
          <div className="space-y-4">
            <h3 className="font-serif text-sm font-bold text-[#1B1B1B] flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#B23A2F]" />
              Chi tiết kỹ năng
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Matched Skills */}
              <div className="rounded border border-[#D5E4D8] bg-[#EDF3EE]/30 p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#3F6B4A]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  Kỹ năng phù hợp ({match.matchedSkills?.length || 0})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {match.matchedSkills && match.matchedSkills.length > 0 ? (
                    match.matchedSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded border border-[#D5E4D8] bg-[#EDF3EE] px-2 py-0.5 text-xs font-medium text-[#3F6B4A]"
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-[#6B6B6B] italic">Không có kỹ năng khớp trực tiếp</span>
                  )}
                </div>
              </div>

              {/* Missing Skills */}
              <div className="rounded border border-[#EEDCC3] bg-[#FAF4EB]/30 p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#A8752E]">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  Kỹ năng còn thiếu ({match.missingSkills?.length || 0})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {match.missingSkills && match.missingSkills.length > 0 ? (
                    match.missingSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded border border-[#EEDCC3] bg-[#FAF4EB] px-2 py-0.5 text-xs font-medium text-[#A8752E]"
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-[#3F6B4A] italic">Đáp ứng đầy đủ kỹ năng yêu cầu</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Detailed AI Explanation Attributes */}
          <div className="space-y-3">
            <h3 className="font-serif text-sm font-bold text-[#1B1B1B] flex items-center gap-2">
              <BrainCircuit className="h-4 w-4 text-[#B23A2F]" />
              Phân tích chi tiết từ thuật toán matching
            </h3>

            {explanationEntries.length > 0 ? (
              <div className="divide-y divide-[#F0EEEA] rounded border border-[#E5E3DC] bg-[#FFFFFF] text-xs">
                {explanationEntries.map(([key, val]) => {
                  const label = EXPLANATION_KEY_LABELS[key] || key;
                  return (
                    <div
                      key={key}
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between px-3.5 py-2.5 gap-1"
                    >
                      <span className="text-[#6B6B6B] font-medium">{label}</span>
                      <div className="text-right sm:text-left">{formatValue(val)}</div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[#6B6B6B] italic">Chưa có thông tin phân tích chi tiết bổ sung.</p>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E3DC] bg-[#FFFFFF] px-6 py-4">
          <Link
            href={`/hr/jobs/${jobId}/applications/${match.applicationId}`}
            className={getButtonClassName({ variant: "secondary", size: "sm", className: "gap-1.5 text-xs" })}
          >
            <FileText className="h-3.5 w-3.5" />
            Xem hồ sơ ứng tuyển
            <ExternalLink className="h-3 w-3 text-[#6B6B6B]" />
          </Link>

          <Button type="button" variant="primary" size="sm" onClick={onClose} className="text-xs">
            Đóng
          </Button>
        </div>
      </div>
    </div>
  );
}
