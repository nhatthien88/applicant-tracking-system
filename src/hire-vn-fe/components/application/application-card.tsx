import React from "react";
import Link from "next/link";
import { CandidateApplicationSummaryResponse, ApplicationStatus } from "@/types/application";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/date-utils";
import { FileText, Calendar, ArrowRight, Tag } from "lucide-react";

interface ApplicationCardProps {
  application: CandidateApplicationSummaryResponse;
}

export function ApplicationCard({ application }: ApplicationCardProps) {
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

  return (
    <Card className="border-[#E5E3DC] bg-[#FFFFFF] transition-colors hover:border-[#D1CEBF]">
      <CardContent className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2.5 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={`/candidate/applications/${application.id}`}
                className="font-serif text-base sm:text-lg font-bold text-[#1B1B1B] hover:text-[#B23A2F] transition-colors truncate max-w-full"
              >
                {application.job.title}
              </Link>
              {getStatusBadge(application.status)}
            </div>

            <div className="flex flex-wrap items-center gap-y-1.5 gap-x-5 text-xs text-[#6B6B6B]">
              <div className="flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5 text-[#6B6B6B] shrink-0" />
                <span>
                  Mã đơn: <strong className="font-medium text-[#1B1B1B]">#{application.id}</strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-[#B23A2F] shrink-0" />
                <span className="truncate max-w-[200px] sm:max-w-[280px]">
                  CV: <strong className="font-medium text-[#1B1B1B]">{application.resumeFileName}</strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#6B6B6B] shrink-0" />
                <span>
                  Ngày nộp: <strong className="font-medium text-[#1B1B1B]">{formatDate(application.createdAt)}</strong>
                </span>
              </div>
            </div>
          </div>

          <div className="shrink-0 pt-2 sm:pt-0">
            <Link
              href={`/candidate/applications/${application.id}`}
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#E5E3DC] bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-medium text-[#1B1B1B] hover:bg-[#F7F6F2] hover:text-[#B23A2F] hover:border-[#B23A2F]/40 transition-colors"
            >
              <span>Xem chi tiết</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
