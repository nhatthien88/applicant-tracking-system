import React, { useState } from "react";
import {
  ResumeReviewResponse,
  ReviewParsedResumeRequest,
  ReviewedExperienceItem,
  ReviewedEducationItem,
} from "@/types/resume";
import { reviewParsedResume } from "@/services/resume-service";
import { normalizeResumeDataForForm } from "@/lib/resume-normalizer";
import { ApiRequestError } from "@/services/api";
import { formatDateTime } from "@/lib/date-utils";
import { getSafeVietnameseErrorMessage } from "@/lib/error-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Save,
  Plus,
  Trash2,
  AlertCircle,
  RotateCw,
  CheckCircle2,
  Briefcase,
  GraduationCap,
  Sparkles,
  User,
  FileText,
  X,
} from "lucide-react";

interface ResumeReviewFormProps {
  parsedResume: ResumeReviewResponse;
  jobId: number;
  applicationId: number;
  onSaveSuccess: (updated: ResumeReviewResponse) => void;
  onReloadRequested: () => void;
  className?: string;
}

export function ResumeReviewForm({
  parsedResume,
  jobId,
  applicationId,
  onSaveSuccess,
  onReloadRequested,
  className = "",
}: ResumeReviewFormProps) {
  const [formData, setFormData] = useState(() => normalizeResumeDataForForm(parsedResume));
  const [newSkill, setNewSkill] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isConflict409, setIsConflict409] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Handle thay đổi thông tin cá nhân / tóm tắt
  const handleTextChange = (field: "fullName" | "email" | "phoneNumber" | "summary", value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // Handle thêm / xóa kỹ năng
  const handleAddSkill = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newSkill.trim();
    if (trimmed && !formData.skills.includes(trimmed)) {
      setFormData((prev) => ({
        ...prev,
        skills: [...prev.skills, trimmed],
      }));
      setNewSkill("");
    }
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skillToRemove),
    }));
  };

  // Handle Kinh nghiệm làm việc
  const handleAddExperience = () => {
    const newExp: ReviewedExperienceItem = {
      company: "",
      position: "",
      startDate: "",
      endDate: "",
      description: "",
    };
    setFormData((prev) => ({
      ...prev,
      experiences: [...prev.experiences, newExp],
    }));
  };

  const handleExperienceChange = (index: number, field: keyof ReviewedExperienceItem, value: string) => {
    setFormData((prev) => {
      const next = [...prev.experiences];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, experiences: next };
    });
  };

  const handleRemoveExperience = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      experiences: prev.experiences.filter((_, i) => i !== index),
    }));
  };

  // Handle Học vấn
  const handleAddEducation = () => {
    const newEdu: ReviewedEducationItem = {
      school: "",
      degree: "",
      major: "",
      startDate: "",
      endDate: "",
    };
    setFormData((prev) => ({
      ...prev,
      educations: [...prev.educations, newEdu],
    }));
  };

  const handleEducationChange = (index: number, field: keyof ReviewedEducationItem, value: string) => {
    setFormData((prev) => {
      const next = [...prev.educations];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, educations: next };
    });
  };

  const handleRemoveEducation = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      educations: prev.educations.filter((_, i) => i !== index),
    }));
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);
    setIsConflict409(false);
    setSuccessMessage(null);

    // Client-side length & format validations
    const trimmedName = formData.fullName.trim();
    if (trimmedName.length > 255) {
      setErrorMessage("Họ và tên không được vượt quá 255 ký tự.");
      setIsSubmitting(false);
      return;
    }

    const trimmedEmail = formData.email.trim();
    if (trimmedEmail.length > 255) {
      setErrorMessage("Địa chỉ Email không được vượt quá 255 ký tự.");
      setIsSubmitting(false);
      return;
    }
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage("Địa chỉ Email không đúng định dạng.");
      setIsSubmitting(false);
      return;
    }

    const trimmedPhone = formData.phoneNumber.trim();
    if (trimmedPhone.length > 50) {
      setErrorMessage("Số điện thoại không được vượt quá 50 ký tự.");
      setIsSubmitting(false);
      return;
    }

    const trimmedSummary = formData.summary.trim();
    if (trimmedSummary.length > 4000) {
      setErrorMessage("Tóm tắt nghề nghiệp không được vượt quá 4000 ký tự.");
      setIsSubmitting(false);
      return;
    }

    // Validate experiences lengths
    for (let i = 0; i < formData.experiences.length; i++) {
      const exp = formData.experiences[i];
      if (exp.company && exp.company.length > 255) {
        setErrorMessage(`Tên công ty ở mục kinh nghiệm #${i + 1} không được vượt quá 255 ký tự.`);
        setIsSubmitting(false);
        return;
      }
      if (exp.position && exp.position.length > 255) {
        setErrorMessage(`Vị trí ở mục kinh nghiệm #${i + 1} không được vượt quá 255 ký tự.`);
        setIsSubmitting(false);
        return;
      }
      if (exp.startDate && exp.startDate.length > 50) {
        setErrorMessage(`Thời gian bắt đầu ở mục kinh nghiệm #${i + 1} không được vượt quá 50 ký tự.`);
        setIsSubmitting(false);
        return;
      }
      if (exp.endDate && exp.endDate.length > 50) {
        setErrorMessage(`Thời gian kết thúc ở mục kinh nghiệm #${i + 1} không được vượt quá 50 ký tự.`);
        setIsSubmitting(false);
        return;
      }
      if (exp.description && exp.description.length > 4000) {
        setErrorMessage(`Mô tả ở mục kinh nghiệm #${i + 1} không được vượt quá 4000 ký tự.`);
        setIsSubmitting(false);
        return;
      }
    }

    // Validate educations lengths
    for (let i = 0; i < formData.educations.length; i++) {
      const edu = formData.educations[i];
      if (edu.school && edu.school.length > 255) {
        setErrorMessage(`Tên trường ở mục học vấn #${i + 1} không được vượt quá 255 ký tự.`);
        setIsSubmitting(false);
        return;
      }
      if (edu.degree && edu.degree.length > 255) {
        setErrorMessage(`Bằng cấp ở mục học vấn #${i + 1} không được vượt quá 255 ký tự.`);
        setIsSubmitting(false);
        return;
      }
      if (edu.major && edu.major.length > 255) {
        setErrorMessage(`Chuyên ngành ở mục học vấn #${i + 1} không được vượt quá 255 ký tự.`);
        setIsSubmitting(false);
        return;
      }
      if (edu.startDate && edu.startDate.length > 50) {
        setErrorMessage(`Thời gian bắt đầu ở mục học vấn #${i + 1} không được vượt quá 50 ký tự.`);
        setIsSubmitting(false);
        return;
      }
      if (edu.endDate && edu.endDate.length > 50) {
        setErrorMessage(`Thời gian tốt nghiệp ở mục học vấn #${i + 1} không được vượt quá 50 ký tự.`);
        setIsSubmitting(false);
        return;
      }
    }

    // Chuẩn bị payload đúng contract JSON arrays
    const payload: ReviewParsedResumeRequest = {
      version: parsedResume.version,
      fullName: trimmedName || null,
      email: trimmedEmail || null,
      phoneNumber: trimmedPhone || null,
      summary: trimmedSummary || null,
      skills: formData.skills.map((s) => s.trim()).filter(Boolean),
      experiences: formData.experiences.map((exp) => ({
        company: exp.company.trim(),
        position: exp.position.trim(),
        startDate: exp.startDate?.trim() || undefined,
        endDate: exp.endDate?.trim() || undefined,
        description: exp.description?.trim() || undefined,
      })),
      educations: formData.educations.map((edu) => ({
        school: edu.school.trim(),
        degree: edu.degree?.trim() || undefined,
        major: edu.major?.trim() || undefined,
        startDate: edu.startDate?.trim() || undefined,
        endDate: edu.endDate?.trim() || undefined,
      })),
    };

    try {
      const updated = await reviewParsedResume(jobId, applicationId, payload);
      setSuccessMessage("Hồ sơ đã được lưu và xác nhận thành công.");
      setIsSubmitting(false);
      onSaveSuccess(updated);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 409) {
          setIsConflict409(true);
          setErrorMessage(
            "Dữ liệu hồ sơ này đã được cập nhật ở nơi khác. Vui lòng tải lại dữ liệu mới nhất trước khi lưu.",
          );
        } else if (err.status === 400) {
          setErrorMessage(getSafeVietnameseErrorMessage(err, "Dữ liệu nhập vào không hợp lệ. Vui lòng kiểm tra lại."));
        } else {
          setErrorMessage(getSafeVietnameseErrorMessage(err, "Không thể lưu hồ sơ. Vui lòng thử lại sau."));
        }
      } else {
        setErrorMessage("Không thể kết nối đến máy chủ. Vui lòng thử lại sau.");
      }
      setIsSubmitting(false);
    }
  };

  const isReviewed = parsedResume.reviewStatus === "REVIEWED";

  return (
    <Card className={`border-[#E5E3DC] bg-[#FFFFFF] shadow-sm ${className}`}>
      <CardHeader className="border-b border-[#E5E3DC] pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base font-bold text-[#1B1B1B] flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#B23A2F]" />
              Biên tập & Xác nhận CV
            </CardTitle>
          </div>

          <div className="flex items-center gap-2">
            {isReviewed ? (
              <Badge variant="success" className="gap-1 text-xs py-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#3F6B4A]" />
                <span>Đã được HR xác nhận</span>
              </Badge>
            ) : (
              <Badge variant="neutral" className="text-xs py-1">
                Chưa xác nhận
              </Badge>
            )}
          </div>
        </div>

        {isReviewed && parsedResume.reviewedAt && (
          <div className="text-[11px] text-[#3F6B4A] mt-2 font-medium flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3" />
            <span>
              Thời gian xác nhận: {formatDateTime(parsedResume.reviewedAt)} (Phiên bản #{parsedResume.version})
            </span>
          </div>
        )}
      </CardHeader>

      <CardContent className="p-6">
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {/* Thông báo Conflict 409 */}
          {isConflict409 && (
            <div className="rounded-[4px] border border-[#EFCBC8] bg-[#F8EDED] p-4 text-xs text-[#8C2E24] space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>Xung đột dữ liệu (Phiên bản đã thay đổi)</span>
              </div>
              <p>
                Dữ liệu của hồ sơ này đã được cập nhật bởi người dùng hoặc quy trình khác. Vui lòng tải lại dữ liệu mới
                nhất để tiếp tục.
              </p>
              <div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={onReloadRequested}
                  className="gap-1.5 text-xs text-[#1B1B1B]"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  Tải lại dữ liệu mới nhất
                </Button>
              </div>
            </div>
          )}

          {/* Thông báo lỗi thông thường */}
          {!isConflict409 && errorMessage && (
            <div className="rounded-[4px] border border-[#EFCBC8] bg-[#F8EDED] p-3 text-xs text-[#8C2E24] flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Thông báo thành công */}
          {successMessage && (
            <div className="rounded-[4px] border border-[#D5E4D8] bg-[#EDF3EE] p-3 text-xs text-[#3F6B4A] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* 1. Thông tin cá nhân */}
          <div className="space-y-4">
            <div className="flex items-center gap-1.5 font-bold text-xs uppercase tracking-wider text-[#B23A2F] border-b border-[#F0EEEA] pb-1">
              <User className="h-3.5 w-3.5" />
              <span>1. Thông tin cá nhân</span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="fullName" className="block text-xs font-semibold text-[#1B1B1B]">
                  Họ và tên
                </label>
                <Input
                  id="fullName"
                  value={formData.fullName}
                  onChange={(e) => handleTextChange("fullName", e.target.value)}
                  placeholder="Ví dụ: Nguyễn Văn A"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="email" className="block text-xs font-semibold text-[#1B1B1B]">
                  Địa chỉ Email
                </label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleTextChange("email", e.target.value)}
                  placeholder="Ví dụ: candidate@example.com"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label htmlFor="phoneNumber" className="block text-xs font-semibold text-[#1B1B1B]">
                  Số điện thoại
                </label>
                <Input
                  id="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={(e) => handleTextChange("phoneNumber", e.target.value)}
                  placeholder="Ví dụ: 0901234567"
                />
              </div>
            </div>
          </div>

          {/* 2. Tóm tắt nghề nghiệp */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 font-bold text-xs uppercase tracking-wider text-[#B23A2F] border-b border-[#F0EEEA] pb-1">
              <FileText className="h-3.5 w-3.5" />
              <span>2. Tóm tắt nghề nghiệp (Summary)</span>
            </div>

            <div>
              <label htmlFor="summary" className="sr-only">
                Tóm tắt nghề nghiệp
              </label>
              <textarea
                id="summary"
                value={formData.summary}
                onChange={(e) => handleTextChange("summary", e.target.value)}
                placeholder="Tóm tắt ngắn gọn năng lực, định hướng và thế mạnh chuyên môn của ứng viên..."
                rows={3}
                className="w-full rounded-[4px] border border-[#D4D1C7] bg-[#FFFFFF] p-2.5 text-xs text-[#1B1B1B] placeholder-[#9E9B91] focus:border-[#B23A2F] focus:outline-none focus:ring-1 focus:ring-[#B23A2F]"
              />
            </div>
          </div>

          {/* 3. Kỹ năng chuyên môn */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[#F0EEEA] pb-1">
              <div className="flex items-center gap-1.5 font-bold text-xs uppercase tracking-wider text-[#B23A2F]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>3. Kỹ năng chuyên môn ({formData.skills.length})</span>
              </div>
            </div>

            {/* Danh sách Tags */}
            <div className="flex flex-wrap gap-1.5 min-h-[38px] p-2.5 rounded-[4px] border border-[#D4D1C7] bg-[#FAF9F6] focus-within:border-[#B23A2F]">
              {formData.skills.length === 0 ? (
                <span className="text-xs text-[#9E9B91] italic">Chưa có kỹ năng nào. Nhập và bấm Thêm để bổ sung.</span>
              ) : (
                formData.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1 rounded-[4px] bg-[#FFFFFF] border border-[#E5E3DC] px-2 py-1 text-xs font-medium text-[#1B1B1B]"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      className="text-[#6B6B6B] hover:text-[#B23A2F] transition-colors focus:outline-none"
                      title={`Xóa kỹ năng ${skill}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))
              )}
            </div>

            {/* Input thêm kỹ năng */}
            <div className="flex gap-2">
              <Input
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                placeholder="Nhập tên kỹ năng mới (ví dụ: Java, Docker, React)..."
                className="text-xs"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => handleAddSkill()}
                className="gap-1 text-xs shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm
              </Button>
            </div>
          </div>

          {/* 4. Kinh nghiệm làm việc */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#F0EEEA] pb-1">
              <div className="flex items-center gap-1.5 font-bold text-xs uppercase tracking-wider text-[#B23A2F]">
                <Briefcase className="h-3.5 w-3.5" />
                <span>4. Kinh nghiệm làm việc ({formData.experiences.length})</span>
              </div>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleAddExperience}
                className="gap-1 text-xs h-7"
              >
                <Plus className="h-3 w-3" />
                Thêm mục kinh nghiệm
              </Button>
            </div>

            {formData.experiences.length === 0 ? (
              <div className="rounded-[4px] border border-dashed border-[#D4D1C7] p-4 text-center text-xs text-[#6B6B6B]">
                Chưa có dữ liệu kinh nghiệm làm việc. Bấm &quot;Thêm mục kinh nghiệm&quot; để bổ sung.
              </div>
            ) : (
              <div className="space-y-4">
                {formData.experiences.map((exp, idx) => (
                  <div
                    key={`exp-item-${idx}`}
                    className="rounded-[4px] border border-[#E5E3DC] bg-[#FAF9F6] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between border-b border-[#E5E3DC] pb-2">
                      <span className="font-bold text-xs text-[#1B1B1B]">Kinh nghiệm #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveExperience(idx)}
                        className="inline-flex items-center gap-1 text-[11px] text-[#8C2E24] hover:text-[#5C1D17] transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Xóa
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-[#1B1B1B]">Công ty / Tổ chức</label>
                        <Input
                          value={exp.company}
                          onChange={(e) => handleExperienceChange(idx, "company", e.target.value)}
                          placeholder="Ví dụ: Công ty Cổ phần ABC"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-[#1B1B1B]">Vị trí / Chức danh</label>
                        <Input
                          value={exp.position}
                          onChange={(e) => handleExperienceChange(idx, "position", e.target.value)}
                          placeholder="Ví dụ: Backend Developer"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-[#1B1B1B]">Thời gian bắt đầu</label>
                        <Input
                          value={exp.startDate || ""}
                          onChange={(e) => handleExperienceChange(idx, "startDate", e.target.value)}
                          placeholder="Ví dụ: 01/2021 hoặc 2021"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-[#1B1B1B]">Thời gian kết thúc</label>
                        <Input
                          value={exp.endDate || ""}
                          onChange={(e) => handleExperienceChange(idx, "endDate", e.target.value)}
                          placeholder="Ví dụ: 03/2023 hoặc Hiện tại"
                        />
                      </div>

                      <div className="space-y-1 sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-[#1B1B1B]">
                          Mô tả công việc & Thành tựu
                        </label>
                        <textarea
                          value={exp.description || ""}
                          onChange={(e) => handleExperienceChange(idx, "description", e.target.value)}
                          placeholder="Mô tả các dự án đã tham gia, công nghệ sử dụng và kết quả đạt được..."
                          rows={2}
                          className="w-full rounded-[4px] border border-[#D4D1C7] bg-[#FFFFFF] p-2 text-xs text-[#1B1B1B] placeholder-[#9E9B91] focus:border-[#B23A2F] focus:outline-none focus:ring-1 focus:ring-[#B23A2F]"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 5. Học vấn */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#F0EEEA] pb-1">
              <div className="flex items-center gap-1.5 font-bold text-xs uppercase tracking-wider text-[#B23A2F]">
                <GraduationCap className="h-3.5 w-3.5" />
                <span>5. Học vấn & Bằng cấp ({formData.educations.length})</span>
              </div>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleAddEducation}
                className="gap-1 text-xs h-7"
              >
                <Plus className="h-3 w-3" />
                Thêm mục học vấn
              </Button>
            </div>

            {formData.educations.length === 0 ? (
              <div className="rounded-[4px] border border-dashed border-[#D4D1C7] p-4 text-center text-xs text-[#6B6B6B]">
                Chưa có dữ liệu học vấn. Bấm &quot;Thêm mục học vấn&quot; để bổ sung.
              </div>
            ) : (
              <div className="space-y-4">
                {formData.educations.map((edu, idx) => (
                  <div
                    key={`edu-item-${idx}`}
                    className="rounded-[4px] border border-[#E5E3DC] bg-[#FAF9F6] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between border-b border-[#E5E3DC] pb-2">
                      <span className="font-bold text-xs text-[#1B1B1B]">Học vấn #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveEducation(idx)}
                        className="inline-flex items-center gap-1 text-[11px] text-[#8C2E24] hover:text-[#5C1D17] transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Xóa
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1 sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-[#1B1B1B]">Trường / Cơ sở đào tạo</label>
                        <Input
                          value={edu.school}
                          onChange={(e) => handleEducationChange(idx, "school", e.target.value)}
                          placeholder="Ví dụ: Đại học Bách Khoa Hà Nội"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-[#1B1B1B]">Bằng cấp</label>
                        <Input
                          value={edu.degree || ""}
                          onChange={(e) => handleEducationChange(idx, "degree", e.target.value)}
                          placeholder="Ví dụ: Kỹ sư / Cử nhân"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-[#1B1B1B]">Chuyên ngành</label>
                        <Input
                          value={edu.major || ""}
                          onChange={(e) => handleEducationChange(idx, "major", e.target.value)}
                          placeholder="Ví dụ: Khoa học máy tính"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-[#1B1B1B]">Thời gian bắt đầu</label>
                        <Input
                          value={edu.startDate || ""}
                          onChange={(e) => handleEducationChange(idx, "startDate", e.target.value)}
                          placeholder="Ví dụ: 09/2017"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-[#1B1B1B]">Thời gian tốt nghiệp</label>
                        <Input
                          value={edu.endDate || ""}
                          onChange={(e) => handleEducationChange(idx, "endDate", e.target.value)}
                          placeholder="Ví dụ: 06/2022"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E5E3DC]">
            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isSubmitting}
              disabled={isSubmitting || isConflict409}
              className="gap-2 shrink-0 font-medium"
            >
              <Save className="h-4 w-4" />
              Lưu và xác nhận hồ sơ
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
