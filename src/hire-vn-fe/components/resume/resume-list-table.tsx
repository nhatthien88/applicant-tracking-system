"use client";

import React, { useState } from "react";
import { ResumeResponse, ParsingStatus } from "@/types/resume";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatFileSize } from "@/lib/date-utils";
import { FileText, Trash2, Loader2, AlertCircle, RotateCw } from "lucide-react";

interface ResumeListTableProps {
  resumes: ResumeResponse[];
  onDelete: (resumeId: number) => Promise<void>;
  deletingId: number | null;
  onRetry: (resumeId: number) => Promise<void>;
  retryingId: number | null;
}

export function ResumeListTable({ resumes, onDelete, deletingId, onRetry, retryingId }: ResumeListTableProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const getStatusBadge = (status: ParsingStatus) => {
    switch (status) {
      case "PENDING":
        return <Badge variant="neutral">Đang chờ xử lý</Badge>;
      case "PROCESSING":
        return (
          <Badge variant="warning" className="gap-1">
            <Loader2 className="h-3 w-3 animate-spin" />
            Đang trích xuất
          </Badge>
        );
      case "SUCCESS":
        return <Badge variant="success">Đã trích xuất</Badge>;
      case "FAILED":
        return <Badge variant="error">Trích xuất thất bại</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  const handleDeleteClick = (resumeId: number) => {
    setConfirmDeleteId(resumeId);
  };

  const handleCancelDelete = () => {
    setConfirmDeleteId(null);
  };

  const handleConfirmDelete = async (resumeId: number) => {
    try {
      await onDelete(resumeId);
    } finally {
      setConfirmDeleteId(null);
    }
  };

  return (
    <Card className="border-[#E5E3DC] bg-[#FFFFFF]">
      <CardHeader className="border-b border-[#E5E3DC] pb-4">
        <CardTitle className="text-base font-bold text-[#1B1B1B]">Danh sách Hồ sơ CV đã tải lên</CardTitle>
        <CardDescription className="text-xs text-[#6B6B6B]">
          Quản lý các bản CV dùng để nộp vào các vị trí việc làm đang tuyển dụng
        </CardDescription>
      </CardHeader>

      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#3A3A3A]">
            <thead className="border-b-2 border-[#E5E3DC] bg-[#FAF9F6]">
              <tr>
                <th scope="col" className="px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#6B6B6B]">
                  Tên tệp
                </th>
                <th scope="col" className="px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#6B6B6B]">
                  Ngày tải lên
                </th>
                <th scope="col" className="px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#6B6B6B]">
                  Dung lượng
                </th>
                <th scope="col" className="px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#6B6B6B]">
                  Trạng thái trích xuất
                </th>
                <th
                  scope="col"
                  className="px-5 py-3 text-right text-[10px] font-semibold uppercase tracking-wider text-[#6B6B6B]"
                >
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E3DC]">
              {resumes.map((resume) => {
                const isDeleting = deletingId === resume.id;
                const isRetrying = retryingId === resume.id;
                const isConfirming = confirmDeleteId === resume.id;
                const isAnyActionRunning = deletingId !== null || retryingId !== null;

                return (
                  <tr key={resume.id} className="hover:bg-[#FAF9F6] transition-colors duration-150">
                    <td className="px-5 py-4 font-medium text-[#1B1B1B]">
                      <div className="flex items-center gap-2.5">
                        <FileText className="h-4 w-4 shrink-0 text-[#B23A2F]" />
                        <span className="max-w-[220px] truncate sm:max-w-[320px]">{resume.fileName}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-[#6B6B6B] whitespace-nowrap">{formatDateTime(resume.createdAt)}</td>
                    <td className="px-5 py-4 text-[#6B6B6B] whitespace-nowrap">{formatFileSize(resume.fileSize)}</td>
                    <td className="px-5 py-4 whitespace-nowrap">{getStatusBadge(resume.parsingStatus)}</td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      {isConfirming ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <span className="text-[11px] text-[#8C2E24] font-medium mr-1">Xác nhận xóa?</span>
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={isDeleting || isAnyActionRunning}
                            isLoading={isDeleting}
                            onClick={() => handleConfirmDelete(resume.id)}
                            className="h-7 px-2 text-xs"
                          >
                            Xóa
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isDeleting || isAnyActionRunning}
                            onClick={handleCancelDelete}
                            className="h-7 px-2 text-xs text-[#6B6B6B]"
                          >
                            Hủy
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-1">
                          {resume.parsingStatus === "FAILED" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={isAnyActionRunning}
                              isLoading={isRetrying}
                              onClick={() => onRetry(resume.id)}
                              className="h-8 px-2 text-xs text-[#B23A2F] hover:bg-[#FAF0EE] hover:text-[#962F26]"
                              aria-label={`Thử lại trích xuất tệp ${resume.fileName}`}
                              title="Thử lại trích xuất"
                            >
                              {!isRetrying && <RotateCw className="h-3.5 w-3.5" />}
                              <span className="hidden sm:inline">Thử lại</span>
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isDeleting || isAnyActionRunning}
                            onClick={() => handleDeleteClick(resume.id)}
                            className="h-8 px-2.5 text-xs text-[#6B6B6B] hover:bg-[#F8EDED] hover:text-[#8C2E24]"
                            aria-label={`Xóa tệp ${resume.fileName}`}
                          >
                            {isDeleting ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {resumes.some((r) => r.parsingStatus === "FAILED") && (
          <div className="border-t border-[#E5E3DC] bg-[#F8EDED]/40 p-4 text-xs text-[#8C2E24]">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Một số bản CV trích xuất không thành công. Bạn có thể thử lại trích xuất hoặc xóa và tải lên tệp khác.
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
