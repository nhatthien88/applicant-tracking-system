"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ApplicationStatus } from "@/types/application";
import { formatDateTime } from "@/lib/date-utils";
import { Clock, Calendar, CheckCircle } from "lucide-react";

interface ApplicationTimelineCardProps {
  status: ApplicationStatus;
  createdAt: string;
  reviewedAt?: string | null;
  updatedAt: string;
}

export function ApplicationTimelineCard({ status, createdAt, reviewedAt, updatedAt }: ApplicationTimelineCardProps) {
  const getStatusBadge = (s: ApplicationStatus) => {
    switch (s) {
      case "PENDING":
        return <Badge variant="neutral">Chờ xử lý</Badge>;
      case "ACCEPTED":
        return <Badge variant="success">Được chấp nhận</Badge>;
      case "REJECTED":
        return <Badge variant="error">Bị từ chối</Badge>;
      default:
        return <Badge variant="neutral">{s}</Badge>;
    }
  };

  return (
    <Card className="border-[#E5E3DC] bg-[#FFFFFF] shadow-sm">
      <CardHeader className="border-b border-[#E5E3DC] pb-3">
        <CardTitle className="text-sm font-bold text-[#1B1B1B] flex items-center gap-2">
          <Clock className="h-4 w-4 text-[#B23A2F]" />
          Tiến trình đơn ứng tuyển
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6 space-y-4 text-xs">
        <div className="space-y-3 divide-y divide-[#F0EEEA]">
          <div className="pt-1">
            <span className="text-[#6B6B6B] block">Trạng thái xét duyệt:</span>
            <div className="mt-1">{getStatusBadge(status)}</div>
          </div>

          <div className="pt-3">
            <span className="text-[#6B6B6B] block">Ngày nộp đơn:</span>
            <span className="font-medium text-[#1B1B1B] mt-0.5 flex items-center gap-1">
              <Calendar className="h-3 w-3 text-[#6B6B6B]" />
              {formatDateTime(createdAt)}
            </span>
          </div>

          {reviewedAt && (
            <div className="pt-3">
              <span className="text-[#6B6B6B] block">Thời gian duyệt đơn:</span>
              <span className="font-medium text-[#1B1B1B] mt-0.5 flex items-center gap-1 text-[#3F6B4A]">
                <CheckCircle className="h-3 w-3 text-[#3F6B4A]" />
                {formatDateTime(reviewedAt)}
              </span>
            </div>
          )}

          <div className="pt-3">
            <span className="text-[#6B6B6B] block">Cập nhật lần cuối:</span>
            <span className="font-medium text-[#1B1B1B] mt-0.5">{formatDateTime(updatedAt)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
