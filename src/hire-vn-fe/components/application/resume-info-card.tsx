"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApplicationResumeSummary } from "@/types/application";
import { getApplicationResumePdf } from "@/services/application-service";
import { ApiRequestError } from "@/services/api";
import { getSafeVietnameseErrorMessage } from "@/lib/error-utils";
import { FileText, Eye, AlertCircle } from "lucide-react";

interface ResumeInfoCardProps {
  resume: ApplicationResumeSummary;
  jobId: number;
  applicationId: number;
}

export function ResumeInfoCard({ resume, jobId, applicationId }: ResumeInfoCardProps) {
  const [isOpening, setIsOpening] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const getParsingStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return <Badge variant="neutral">Chờ trích xuất</Badge>;
      case "PROCESSING":
        return <Badge variant="warning">Đang trích xuất AI</Badge>;
      case "SUCCESS":
        return <Badge variant="success">Đã trích xuất</Badge>;
      case "FAILED":
        return <Badge variant="error">Trích xuất thất bại</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  const handleViewCv = async () => {
    setIsOpening(true);
    setErrorMessage(null);

    try {
      const blob = await getApplicationResumePdf(jobId, applicationId);
      const blobUrl = URL.createObjectURL(blob);
      const newTab = window.open(blobUrl, "_blank", "noopener,noreferrer");

      // Thu hồi Object URL an toàn sau khi tab đã mở
      setTimeout(() => {
        try {
          URL.revokeObjectURL(blobUrl);
        } catch {
          // Bỏ qua nếu đã thu hồi
        }
      }, 60000);

      if (!newTab || newTab.closed || typeof newTab.closed === "undefined") {
        setErrorMessage("Trình duyệt đã chặn cửa sổ bật lên. Vui lòng cho phép popup để xem tệp CV.");
      }
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 403) {
          setErrorMessage("Bạn không có quyền xem tệp CV của ứng viên này.");
        } else if (err.status === 404) {
          setErrorMessage("Không tìm thấy tệp CV của đơn ứng tuyển này.");
        } else {
          setErrorMessage(getSafeVietnameseErrorMessage(err, "Không thể tải tệp CV. Vui lòng thử lại sau."));
        }
      } else {
        setErrorMessage("Không thể tải tệp CV. Vui lòng thử lại sau.");
      }
    } finally {
      setIsOpening(false);
    }
  };

  return (
    <Card className="border-[#E5E3DC] bg-[#FFFFFF] shadow-sm">
      <CardHeader className="border-b border-[#E5E3DC] pb-3">
        <CardTitle className="text-sm font-bold text-[#1B1B1B] flex items-center gap-2">
          <FileText className="h-4 w-4 text-[#B23A2F]" />
          Tệp hồ sơ CV đính kèm
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6 space-y-4">
        {errorMessage && (
          <div className="flex items-start gap-2.5 rounded-[4px] border border-[#EFCBC8] bg-[#F8EDED] p-3 text-xs text-[#8C2E24]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <p>{errorMessage}</p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-[4px] border border-[#E5E3DC] bg-[#FAF9F6]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-[4px] bg-[#FFFFFF] border border-[#E5E3DC] text-[#B23A2F]">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <span className="font-medium text-xs text-[#1B1B1B] block">{resume.fileName}</span>
              <span className="text-[11px] text-[#6B6B6B]">Mã tệp: #{resume.id}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {getParsingStatusBadge(resume.parsingStatus)}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleViewCv}
              disabled={isOpening}
              isLoading={isOpening}
              className="text-xs h-8"
              aria-label={`Xem CV ${resume.fileName}`}
            >
              {!isOpening && <Eye className="h-3.5 w-3.5" />}
              {isOpening ? "Đang mở CV..." : "Xem CV"}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
