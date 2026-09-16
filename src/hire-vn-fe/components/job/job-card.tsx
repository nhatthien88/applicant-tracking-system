import React from "react";
import Link from "next/link";
import { JobResponse, JobStatus } from "@/types/job";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/date-utils";
import { MapPin, Calendar, ChevronRight } from "lucide-react";

interface JobCardProps {
  job: JobResponse;
}

export function JobCard({ job }: JobCardProps) {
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

  return (
    <Card className="border-[#E5E3DC] bg-[#FFFFFF] transition hover:border-[#B23A2F]/40 hover:shadow-xs">
      <CardContent className="p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/jobs/${job.id}`}
                className="group inline-flex items-center gap-1.5 focus:outline-none focus:ring-1 focus:ring-[#B23A2F]"
              >
                <h3 className="font-serif text-base font-bold text-[#1B1B1B] group-hover:text-[#B23A2F] transition-colors">
                  {job.title}
                </h3>
              </Link>
              {getStatusBadge(job.jobStatus)}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#6B6B6B]">
              <div className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#B23A2F]" />
                <span>{job.location || "Toàn quốc"}</span>
              </div>
              <div className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[#6B6B6B]" />
                <span>
                  Hạn nộp: <strong className="text-[#1B1B1B] font-medium">{formatDate(job.deadline)}</strong>
                </span>
              </div>
            </div>

            {job.description && (
              <p className="line-clamp-2 text-xs leading-relaxed text-[#3A3A3A] pt-1">{job.description}</p>
            )}
          </div>

          <div className="shrink-0 pt-2 sm:pt-0 sm:self-center">
            <Link href={`/jobs/${job.id}`}>
              <Button variant="secondary" size="sm" className="w-full sm:w-auto gap-1 text-xs">
                Xem chi tiết
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
