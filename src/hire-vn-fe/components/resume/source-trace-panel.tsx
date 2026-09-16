import React from "react";
import {
  ResumeExtractionTraceResult,
  FieldSourceTrace,
  ExperienceSourceTrace,
  EducationSourceTrace,
} from "@/types/resume";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfidenceBadge } from "./confidence-badge";
import { Sparkles, FileText, User, Briefcase, GraduationCap, Quote, Info } from "lucide-react";

interface SourceTracePanelProps {
  extractionResult?: ResumeExtractionTraceResult | null;
  className?: string;
}

function TraceFieldItem({ label, trace }: { label: string; trace?: FieldSourceTrace<string> | null }) {
  if (!trace && !label) return null;

  return (
    <div className="space-y-1.5 border-b border-[#F0EEEA] pb-3 last:border-0 last:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
        <span className="font-medium text-[#6B6B6B]">{label}:</span>
        <ConfidenceBadge confidence={trace?.confidence} />
      </div>

      <div className="text-xs font-semibold text-[#1B1B1B]">
        {trace?.value || <span className="italic text-[#6B6B6B]">Chưa có dữ liệu</span>}
      </div>

      {trace?.sourceText && (
        <div className="mt-1 rounded-[4px] border border-[#E5E3DC] bg-[#FAF9F6] p-2 text-[11px] text-[#555555]">
          <div className="flex items-center gap-1 font-semibold text-[#6B6B6B] mb-0.5">
            <Quote className="h-3 w-3 text-[#B23A2F]" />
            <span>Đoạn nguồn trích xuất:</span>
          </div>
          <p className="italic leading-relaxed font-sans">{trace.sourceText}</p>
        </div>
      )}
    </div>
  );
}

export function SourceTracePanel({ extractionResult, className = "" }: SourceTracePanelProps) {
  if (!extractionResult) {
    return (
      <Card className={`border-[#E5E3DC] bg-[#FFFFFF] shadow-sm ${className}`}>
        <CardHeader className="border-b border-[#E5E3DC] pb-3">
          <CardTitle className="text-sm font-bold text-[#1B1B1B] flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#B23A2F]" />
            Truy vết nguồn AI (Source Trace)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 text-center text-xs text-[#6B6B6B]">
          <Info className="mx-auto h-6 w-6 text-[#6B6B6B] mb-2" />
          <p>Không có dữ liệu truy vết nguồn gốc cho hồ sơ này.</p>
        </CardContent>
      </Card>
    );
  }

  const { fullName, email, phoneNumber, summary, skills, experiences, educations } = extractionResult;

  return (
    <Card className={`border-[#E5E3DC] bg-[#FFFFFF] shadow-sm ${className}`}>
      <CardHeader className="border-b border-[#E5E3DC] pb-3">
        <CardTitle className="text-sm font-bold text-[#1B1B1B] flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#B23A2F]" />
          Truy vết nguồn AI (Source Trace)
        </CardTitle>
      </CardHeader>

      <CardContent className="p-6 space-y-6 text-xs max-h-[calc(100vh-200px)] overflow-y-auto">
        {/* Thông tin liên hệ */}
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 font-bold text-[#1B1B1B] text-xs uppercase tracking-wider text-[#B23A2F]">
            <User className="h-3.5 w-3.5" />
            <span>Thông tin cá nhân</span>
          </div>
          <div className="rounded-[4px] border border-[#E5E3DC] bg-[#FFFFFF] p-3 space-y-3">
            <TraceFieldItem label="Họ và tên" trace={fullName} />
            <TraceFieldItem label="Email" trace={email} />
            <TraceFieldItem label="Số điện thoại" trace={phoneNumber} />
          </div>
        </div>

        {/* Tóm tắt */}
        {summary && (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 font-bold text-[#1B1B1B] text-xs uppercase tracking-wider text-[#B23A2F]">
              <FileText className="h-3.5 w-3.5" />
              <span>Tóm tắt nghề nghiệp</span>
            </div>
            <div className="rounded-[4px] border border-[#E5E3DC] bg-[#FFFFFF] p-3">
              <TraceFieldItem label="Nội dung tóm tắt" trace={summary} />
            </div>
          </div>
        )}

        {/* Kỹ năng */}
        {Array.isArray(skills) && skills.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-[#1B1B1B] text-xs uppercase tracking-wider text-[#B23A2F]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Kỹ năng trích xuất ({skills.length})</span>
              </div>
            </div>

            <div className="rounded-[4px] border border-[#E5E3DC] bg-[#FFFFFF] p-3 space-y-2.5">
              {skills.map((skillTrace, idx) => (
                <div
                  key={`skill-trace-${idx}`}
                  className="flex flex-col gap-1 border-b border-[#F0EEEA] pb-2 last:border-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-xs text-[#1B1B1B]">{skillTrace?.value || "—"}</span>
                    <ConfidenceBadge confidence={skillTrace?.confidence} />
                  </div>
                  {skillTrace?.sourceText && (
                    <div className="text-[11px] text-[#6B6B6B] italic">Nguồn: {skillTrace.sourceText}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Kinh nghiệm làm việc */}
        {Array.isArray(experiences) && experiences.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 font-bold text-[#1B1B1B] text-xs uppercase tracking-wider text-[#B23A2F]">
              <Briefcase className="h-3.5 w-3.5" />
              <span>Kinh nghiệm làm việc ({experiences.length})</span>
            </div>

            <div className="space-y-3">
              {experiences.map((exp: ExperienceSourceTrace, idx: number) => (
                <div
                  key={`exp-trace-${idx}`}
                  className="rounded-[4px] border border-[#E5E3DC] bg-[#FFFFFF] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between border-b border-[#F0EEEA] pb-1.5">
                    <span className="font-bold text-xs text-[#1B1B1B]">Kinh nghiệm #{idx + 1}</span>
                    <div className="flex items-center gap-1">
                      <ConfidenceBadge confidence={exp?.company?.confidence} />
                    </div>
                  </div>

                  <TraceFieldItem label="Công ty / Tổ chức" trace={exp?.company} />
                  <TraceFieldItem label="Vị trí / Chức danh" trace={exp?.position} />
                  <TraceFieldItem label="Thời gian bắt đầu" trace={exp?.startDate} />
                  <TraceFieldItem label="Thời gian kết thúc" trace={exp?.endDate} />
                  <TraceFieldItem label="Mô tả công việc" trace={exp?.description} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Học vấn */}
        {Array.isArray(educations) && educations.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 font-bold text-[#1B1B1B] text-xs uppercase tracking-wider text-[#B23A2F]">
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Học vấn & Bằng cấp ({educations.length})</span>
            </div>

            <div className="space-y-3">
              {educations.map((edu: EducationSourceTrace, idx: number) => (
                <div
                  key={`edu-trace-${idx}`}
                  className="rounded-[4px] border border-[#E5E3DC] bg-[#FFFFFF] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between border-b border-[#F0EEEA] pb-1.5">
                    <span className="font-bold text-xs text-[#1B1B1B]">Học vấn #{idx + 1}</span>
                    <ConfidenceBadge confidence={edu?.school?.confidence} />
                  </div>

                  <TraceFieldItem label="Trường / Cơ sở đào tạo" trace={edu?.school} />
                  <TraceFieldItem label="Bằng cấp" trace={edu?.degree} />
                  <TraceFieldItem label="Chuyên ngành" trace={edu?.major} />
                  <TraceFieldItem label="Thời gian bắt đầu" trace={edu?.startDate} />
                  <TraceFieldItem label="Thời gian tốt nghiệp" trace={edu?.endDate} />
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
