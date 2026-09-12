"use client";

import React, { useState, useRef, FormEvent } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Upload, FileUp, AlertCircle, CheckCircle2 } from "lucide-react";
import { uploadResume } from "@/services/resume-service";
import { ApiRequestError } from "@/services/api";
import { getSafeVietnameseErrorMessage } from "@/lib/error-utils";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_RESUMES_LIMIT = 3;

interface ResumeUploadCardProps {
  onUploadSuccess: () => void;
  currentCount: number;
}

export function ResumeUploadCard({ onUploadSuccess, currentCount }: ResumeUploadCardProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isLimitReached = currentCount >= MAX_RESUMES_LIMIT;

  const validateFile = (file: File): string | null => {
    if (!file) {
      return "Vui lòng chọn một tệp CV";
    }

    if (file.size === 0) {
      return "Tệp được chọn không có nội dung (0 bytes). Vui lòng chọn tệp hợp lệ.";
    }

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      return "Chỉ chấp nhận tệp định dạng PDF (.pdf).";
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return "Dung lượng tệp vượt quá giới hạn 5 MB.";
    }

    return null;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setSuccessMsg(null);
    const files = e.target.files;
    if (!files || files.length === 0) {
      setSelectedFile(null);
      return;
    }

    const file = files[0];
    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      return;
    }

    setSelectedFile(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (isLimitReached) {
      setError("Bạn đã đạt giới hạn tối đa 3 CV. Vui lòng xóa bớt CV cũ trước khi tải lên.");
      return;
    }

    if (!selectedFile) {
      setError("Vui lòng chọn một tệp CV trước khi tải lên");
      return;
    }

    const validationError = validateFile(selectedFile);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsUploading(true);

    try {
      await uploadResume(selectedFile);
      setSuccessMsg(`Đã tải lên tệp "${selectedFile.name}" thành công.`);
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      onUploadSuccess();
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 400 || err.status === 409) {
          setError(
            getSafeVietnameseErrorMessage(err, "Không thể tải lên CV. Tài khoản có thể đã đạt giới hạn 3 bản CV."),
          );
        } else if (err.status === 413) {
          setError("Dung lượng tệp quá lớn so với giới hạn của máy chủ.");
        } else {
          setError(getSafeVietnameseErrorMessage(err, "Đã có lỗi xảy ra khi tải lên CV. Vui lòng thử lại."));
        }
      } else {
        setError("Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng.");
      }
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Card className="border-[#E5E3DC] bg-[#FFFFFF]">
      <CardHeader className="border-b border-[#E5E3DC] pb-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base font-bold text-[#1B1B1B]">
              <Upload className="h-4 w-4 text-[#B23A2F]" />
              Tải lên CV mới
            </CardTitle>
            <CardDescription className="text-xs text-[#6B6B6B]">
              Định dạng PDF, dung lượng tối đa 5 MB (Tối đa 3 bản CV cho mỗi tài khoản)
            </CardDescription>
          </div>
          <span className="text-xs font-semibold text-[#6B6B6B]">
            Đã lưu:{" "}
            <span className={isLimitReached ? "text-[#8C2E24] font-bold" : "text-[#1B1B1B]"}>{currentCount}</span>/
            {MAX_RESUMES_LIMIT} CV
          </span>
        </div>
      </CardHeader>

      <CardContent className="p-6">
        {isLimitReached && (
          <div className="mb-4 flex items-start gap-2.5 rounded-[4px] border border-[#EEDCC3] bg-[#FAF4EB] p-3 text-xs text-[#A8752E]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Bạn đã đạt số lượng tối đa 3 CV hoạt động. Vui lòng xóa bớt CV không còn sử dụng trước khi tải lên bản
              mới.
            </span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-[4px] border border-[#EFCBC8] bg-[#F8EDED] p-3 text-xs text-[#8C2E24]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="mb-4 flex items-start gap-2.5 rounded-[4px] border border-[#D5E4D8] bg-[#EDF3EE] p-3 text-xs text-[#3F6B4A]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="resume-file" className="block text-xs font-medium text-[#1B1B1B]">
              Chọn tệp CV định dạng PDF <span className="text-[#8C2E24]">*</span>
            </label>
            <div className="mt-1.5 flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                id="resume-file"
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
                disabled={isUploading || isLimitReached}
                className="block w-full text-xs text-[#3A3A3A] file:mr-4 file:rounded-[4px] file:border file:border-[#E5E3DC] file:bg-[#FFFFFF] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[#1B1B1B] hover:file:bg-[#EFECE6] disabled:cursor-not-allowed disabled:opacity-60"
              />

              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isUploading}
                disabled={!selectedFile || isUploading || isLimitReached}
                className="shrink-0 gap-1.5"
              >
                <FileUp className="h-3.5 w-3.5" />
                {isUploading ? "Đang tải lên..." : "Tải lên CV"}
              </Button>
            </div>
            {selectedFile && !error && (
              <p className="mt-2 text-xs text-[#6B6B6B]">
                Đã chọn: <span className="font-medium text-[#1B1B1B]">{selectedFile.name}</span> (
                {(selectedFile.size / 1024).toFixed(1)} KB)
              </p>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
