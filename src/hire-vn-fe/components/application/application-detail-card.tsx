import React from "react";
import Link from "next/link";
import { ApplicationDetailResponse, ApplicationStatus } from "@/types/application";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatDateTime } from "@/lib/date-utils";
import {
  FileText,
  Calendar,
  Briefcase,
  User,
  Mail,
  Phone,
  MapPin,
  ExternalLink,
  Tag,
  CheckCircle2,
  GraduationCap,
  Sparkles,
} from "lucide-react";

interface ApplicationDetailCardProps {
  application: ApplicationDetailResponse;
}

function extractText(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "string") return val.trim();
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  if (typeof val === "object" && val !== null) {
    if ("value" in val) {
      return extractText((val as { value?: unknown }).value);
    }
  }
  return "";
}

function extractArray(val: unknown): unknown[] {
  if (Array.isArray(val)) return val;
  if (typeof val === "object" && val !== null) {
    if ("value" in val) {
      return extractArray((val as { value?: unknown }).value);
    }
  }
  if (typeof val === "string" && val.trim().length > 0) {
    return val
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
  }
  return [];
}

export function ApplicationDetailCard({ application }: ApplicationDetailCardProps) {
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

  const getParsingStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return <Badge variant="neutral">Đang chờ xử lý</Badge>;
      case "PROCESSING":
        return <Badge variant="warning">Đang trích xuất</Badge>;
      case "SUCCESS":
        return <Badge variant="success">Đã trích xuất</Badge>;
      case "FAILED":
        return <Badge variant="error">Trích xuất thất bại</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  const parsed = application.resume.parsedResume;
  const summaryText = extractText(parsed?.summary);
  const rawSkills = extractArray(parsed?.skills);
  const skillsList = rawSkills.map(extractText).filter((s) => s.length > 0);
  const experiencesList = extractArray(parsed?.experiences);
  const educationsList = extractArray(parsed?.educations);

  const hasParsedData =
    Boolean(parsed) &&
    Boolean(summaryText || skillsList.length > 0 || experiencesList.length > 0 || educationsList.length > 0);

  return (
    <div className="space-y-6">
      {/* Header Summary Card */}
      <Card className="border-[#E5E3DC] bg-[#FFFFFF]">
        <CardContent className="p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-3 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1B1B1B]">{application.job.title}</h1>
                {getStatusBadge(application.status)}
              </div>

              <div className="flex flex-wrap items-center gap-y-2 gap-x-6 text-xs text-[#6B6B6B]">
                <div className="flex items-center gap-1.5">
                  <Tag className="h-4 w-4 text-[#6B6B6B] shrink-0" />
                  <span>
                    Mã đơn: <strong className="font-medium text-[#1B1B1B]">#{application.id}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[#6B6B6B] shrink-0" />
                  <span>
                    Ngày nộp:{" "}
                    <strong className="font-medium text-[#1B1B1B]">{formatDateTime(application.createdAt)}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[#6B6B6B] shrink-0" />
                  <span>
                    Ngày cập nhật:{" "}
                    <strong className="font-medium text-[#1B1B1B]">{formatDateTime(application.updatedAt)}</strong>
                  </span>
                </div>
                {application.reviewedAt && (
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#3F6B4A] shrink-0" />
                    <span>
                      Ngày xét duyệt:{" "}
                      <strong className="font-medium text-[#1B1B1B]">{formatDateTime(application.reviewedAt)}</strong>
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="shrink-0 pt-2 sm:pt-0">
              <Link
                href={`/jobs/${application.job.id}`}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#E5E3DC] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#1B1B1B] hover:bg-[#F7F6F2] hover:text-[#B23A2F] hover:border-[#B23A2F]/40 transition-colors"
              >
                <span>Xem tin tuyển dụng gốc</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Grid Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Candidate Info Card */}
        <Card className="border-[#E5E3DC] bg-[#FFFFFF]">
          <CardHeader className="border-b border-[#E5E3DC] pb-4">
            <CardTitle className="flex items-center gap-2 text-base font-bold text-[#1B1B1B]">
              <User className="h-4 w-4 text-[#B23A2F]" />
              Thông tin ứng viên
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-3.5 text-xs">
            <div className="flex items-center justify-between border-b border-[#F0EEEA] pb-2.5">
              <span className="text-[#6B6B6B]">Họ và tên</span>
              <span className="font-medium text-[#1B1B1B]">{application.candidate.fullName}</span>
            </div>
            <div className="flex items-center justify-between border-b border-[#F0EEEA] pb-2.5">
              <span className="text-[#6B6B6B] flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" /> Email
              </span>
              <span className="font-medium text-[#1B1B1B]">{application.candidate.email}</span>
            </div>
            <div className="flex items-center justify-between border-b border-[#F0EEEA] pb-2.5">
              <span className="text-[#6B6B6B] flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" /> Số điện thoại
              </span>
              <span className="font-medium text-[#1B1B1B]">{application.candidate.phoneNumber || "Chưa cung cấp"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#6B6B6B] flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" /> Địa điểm
              </span>
              <span className="font-medium text-[#1B1B1B]">{application.candidate.location || "Chưa cung cấp"}</span>
            </div>
          </CardContent>
        </Card>

        {/* Resume Info Card */}
        <Card className="border-[#E5E3DC] bg-[#FFFFFF]">
          <CardHeader className="border-b border-[#E5E3DC] pb-4">
            <CardTitle className="flex items-center gap-2 text-base font-bold text-[#1B1B1B]">
              <FileText className="h-4 w-4 text-[#B23A2F]" />
              Hồ sơ CV đã nộp
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-3.5 text-xs">
            <div className="flex items-center justify-between border-b border-[#F0EEEA] pb-2.5">
              <span className="text-[#6B6B6B]">Mã tệp CV</span>
              <span className="font-medium text-[#1B1B1B]">#{application.resume.id}</span>
            </div>
            <div className="flex items-center justify-between border-b border-[#F0EEEA] pb-2.5">
              <span className="text-[#6B6B6B]">Tên tệp đính kèm</span>
              <span className="font-medium text-[#1B1B1B] truncate max-w-[200px] sm:max-w-[240px]">
                {application.resume.fileName}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#6B6B6B]">Trạng thái trích xuất CV</span>
              <div>{getParsingStatusBadge(application.resume.parsingStatus)}</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Parsed Resume Summary Card (if available) */}
      {hasParsedData && parsed && (
        <Card className="border-[#E5E3DC] bg-[#FFFFFF]">
          <CardHeader className="border-b border-[#E5E3DC] pb-4">
            <CardTitle className="flex items-center gap-2 text-base font-bold text-[#1B1B1B]">
              <Sparkles className="h-4 w-4 text-[#B23A2F]" />
              Tóm tắt hồ sơ năng lực
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-5 text-xs leading-relaxed text-[#3A3A3A]">
            {/* Summary */}
            {summaryText && (
              <div className="space-y-1.5">
                <h4 className="font-semibold text-[#1B1B1B]">Tóm tắt bản thân</h4>
                <p className="text-[#6B6B6B] whitespace-pre-line">{summaryText}</p>
              </div>
            )}

            {/* Skills */}
            {skillsList.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-semibold text-[#1B1B1B]">Kỹ năng chuyên môn</h4>
                <div className="flex flex-wrap gap-1.5">
                  {skillsList.map((skill, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center rounded-[4px] border border-[#E5E3DC] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-medium text-[#1B1B1B]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Experiences */}
            {experiencesList.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-semibold text-[#1B1B1B] flex items-center gap-1.5">
                  <Briefcase className="h-3.5 w-3.5 text-[#6B6B6B]" /> Kinh nghiệm làm việc
                </h4>
                <div className="space-y-2.5 pl-2 border-l-2 border-[#E5E3DC]">
                  {experiencesList.map((exp, index) => {
                    const expObj = typeof exp === "object" && exp !== null ? (exp as Record<string, unknown>) : {};
                    const position = extractText(expObj.position);
                    const company = extractText(expObj.company);
                    const startDate = extractText(expObj.startDate);
                    const endDate = extractText(expObj.endDate);
                    const description = extractText(expObj.description);

                    return (
                      <div key={index} className="space-y-0.5">
                        <div className="font-medium text-[#1B1B1B]">
                          {position || "Vị trí chuyên môn"} {company && <span>— {company}</span>}
                        </div>
                        {(startDate || endDate) && (
                          <div className="text-[11px] text-[#6B6B6B]">
                            {startDate ? formatDate(startDate) : "N/A"} - {endDate ? formatDate(endDate) : "Hiện tại"}
                          </div>
                        )}
                        {description && <p className="text-[11px] text-[#6B6B6B] mt-0.5">{description}</p>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Educations */}
            {educationsList.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-semibold text-[#1B1B1B] flex items-center gap-1.5">
                  <GraduationCap className="h-3.5 w-3.5 text-[#6B6B6B]" /> Học vấn & Bằng cấp
                </h4>
                <div className="space-y-2.5 pl-2 border-l-2 border-[#E5E3DC]">
                  {educationsList.map((edu, index) => {
                    const eduObj = typeof edu === "object" && edu !== null ? (edu as Record<string, unknown>) : {};
                    const school = extractText(eduObj.school);
                    const degree = extractText(eduObj.degree);
                    const major = extractText(eduObj.major || eduObj.fieldOfStudy);
                    const startDate = extractText(eduObj.startDate);
                    const endDate = extractText(eduObj.endDate);

                    return (
                      <div key={index} className="space-y-0.5">
                        <div className="font-medium text-[#1B1B1B]">
                          {school || "Trường đào tạo"} {degree && <span>— {degree}</span>}
                        </div>
                        {major && <div className="text-[11px] text-[#6B6B6B]">Chuyên ngành: {major}</div>}
                        {(startDate || endDate) && (
                          <div className="text-[11px] text-[#6B6B6B]">
                            {startDate ? formatDate(startDate) : "N/A"} - {endDate ? formatDate(endDate) : "Hiện tại"}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
