import React from "react";
import { JobResponse, JobStatus } from "@/types/job";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/date-utils";
import { MapPin, Calendar, Briefcase, CheckCircle, Gift, Send, Building } from "lucide-react";

interface JobDetailCardProps {
  job: JobResponse;
  onApplyClick: () => void;
  canApply?: boolean;
}

export function JobDetailCard({ job, onApplyClick, canApply = true }: JobDetailCardProps) {
  const getStatusBadge = (status: JobStatus) => {
    switch (status) {
      case "OPEN":
        return <Badge variant="success">Đang mở tuyển</Badge>;
      case "CLOSED":
        return <Badge variant="neutral">Đã đóng</Badge>;
      case "PAUSED":
        return <Badge variant="warning">Tạm dừng</Badge>;
      case "DRAFT":
        return <Badge variant="neutral">Bản nháp</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  const isClosed = job.jobStatus !== "OPEN";

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <Card className="border-[#E5E3DC] bg-[#FFFFFF]">
        <CardContent className="p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-3 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1B1B1B]">{job.title}</h1>
                {getStatusBadge(job.jobStatus)}
              </div>

              <div className="flex flex-wrap items-center gap-y-2 gap-x-6 text-xs text-[#6B6B6B]">
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#B23A2F] shrink-0" />
                  <span>
                    Địa điểm: <strong className="text-[#1B1B1B] font-medium">{job.location || "Toàn quốc"}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[#6B6B6B] shrink-0" />
                  <span>
                    Hạn nộp hồ sơ: <strong className="text-[#1B1B1B] font-medium">{formatDate(job.deadline)}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Building className="h-4 w-4 text-[#6B6B6B] shrink-0" />
                  <span>Mã tin: #{job.id}</span>
                </div>
              </div>
            </div>

            {canApply && (
              <div className="shrink-0 pt-2 sm:pt-0">
                <Button
                  variant="primary"
                  size="md"
                  onClick={onApplyClick}
                  disabled={isClosed}
                  className="w-full sm:w-auto gap-2 px-6"
                >
                  <Send className="h-4 w-4" />
                  {isClosed ? "Vị trí đã đóng" : "Ứng tuyển ngay"}
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Main Details */}
      <div className="grid grid-cols-1 gap-6">
        {/* Description */}
        <Card className="border-[#E5E3DC] bg-[#FFFFFF]">
          <CardHeader className="border-b border-[#E5E3DC] pb-4">
            <CardTitle className="flex items-center gap-2 text-base font-bold text-[#1B1B1B]">
              <Briefcase className="h-4 w-4 text-[#B23A2F]" />
              Mô tả công việc
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="text-xs sm:text-sm leading-relaxed text-[#3A3A3A] whitespace-pre-line">
              {job.description || "Chưa có thông tin mô tả chi tiết."}
            </div>
          </CardContent>
        </Card>

        {/* Requirements */}
        <Card className="border-[#E5E3DC] bg-[#FFFFFF]">
          <CardHeader className="border-b border-[#E5E3DC] pb-4">
            <CardTitle className="flex items-center gap-2 text-base font-bold text-[#1B1B1B]">
              <CheckCircle className="h-4 w-4 text-[#B23A2F]" />
              Yêu cầu ứng viên
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="text-xs sm:text-sm leading-relaxed text-[#3A3A3A] whitespace-pre-line">
              {job.requirements || "Chưa có thông tin yêu cầu chi tiết."}
            </div>
          </CardContent>
        </Card>

        {/* Benefits */}
        <Card className="border-[#E5E3DC] bg-[#FFFFFF]">
          <CardHeader className="border-b border-[#E5E3DC] pb-4">
            <CardTitle className="flex items-center gap-2 text-base font-bold text-[#1B1B1B]">
              <Gift className="h-4 w-4 text-[#B23A2F]" />
              Quyền lợi được hưởng
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="text-xs sm:text-sm leading-relaxed text-[#3A3A3A] whitespace-pre-line">
              {job.benefits || "Chưa có thông tin quyền lợi chi tiết."}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
