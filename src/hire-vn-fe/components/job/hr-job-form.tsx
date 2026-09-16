import React, { useState } from "react";
import { JobResponse, CreateJobRequest, UpdateJobRequest } from "@/types/job";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ApiRequestError } from "@/services/api";
import { getVietnamTodayString } from "@/lib/date-utils";
import { getSafeVietnameseErrorMessage, mapValidationErrorFieldToVietnamese } from "@/lib/error-utils";
import { AlertCircle, RotateCcw, Save, X } from "lucide-react";

interface HrJobFormProps {
  initialData?: JobResponse | null;
  onSubmit: (data: CreateJobRequest | UpdateJobRequest) => Promise<void>;
  onCancel?: () => void;
  onReload?: () => void;
}

interface FormErrors {
  title?: string;
  location?: string;
  deadline?: string;
  description?: string;
  requirements?: string;
  benefits?: string;
  general?: string;
}

export function HrJobForm({ initialData, onSubmit, onCancel, onReload }: HrJobFormProps) {
  const isEdit = Boolean(initialData);

  const [prevInitialData, setPrevInitialData] = useState(initialData);
  const [title, setTitle] = useState(initialData?.title || "");
  const [location, setLocation] = useState(initialData?.location || "");
  const [deadline, setDeadline] = useState(initialData?.deadline || "");
  const [description, setDescription] = useState(initialData?.description || "");
  const [requirements, setRequirements] = useState(initialData?.requirements || "");
  const [benefits, setBenefits] = useState(initialData?.benefits || "");

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConflict, setIsConflict] = useState(false);

  // Đồng bộ lại toàn bộ dữ liệu form khi initialData thay đổi (React recommended prop-adjustment pattern)
  if (initialData !== prevInitialData) {
    setPrevInitialData(initialData);
    setTitle(initialData?.title || "");
    setLocation(initialData?.location || "");
    setDeadline(initialData?.deadline || "");
    setDescription(initialData?.description || "");
    setRequirements(initialData?.requirements || "");
    setBenefits(initialData?.benefits || "");
    setIsConflict(false);
    setErrors({});
  }

  // Lấy chuỗi ngày hôm nay YYYY-MM-DD theo múi giờ Việt Nam (Asia/Ho_Chi_Minh, GMT+7)
  const todayStr = getVietnamTodayString();

  const validate = (): boolean => {
    const newErrors: FormErrors = {};

    if (!title.trim()) {
      newErrors.title = "Vui lòng nhập tiêu đề công việc.";
    } else if (title.trim().length > 255) {
      newErrors.title = "Tiêu đề công việc không được vượt quá 255 ký tự.";
    }

    if (!location.trim()) {
      newErrors.location = "Vui lòng nhập địa điểm làm việc.";
    } else if (location.trim().length > 255) {
      newErrors.location = "Địa điểm làm việc không được vượt quá 255 ký tự.";
    }

    if (!deadline.trim()) {
      newErrors.deadline = "Vui lòng chọn hạn nộp hồ sơ.";
    } else if (deadline < todayStr) {
      newErrors.deadline = "Hạn nộp hồ sơ phải là ngày hôm nay hoặc trong tương lai.";
    }

    if (!description.trim()) {
      newErrors.description = "Vui lòng nhập mô tả công việc.";
    }

    if (!requirements.trim()) {
      newErrors.requirements = "Vui lòng nhập yêu cầu ứng viên.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsConflict(false);
    setErrors({});

    if (!validate()) return;

    setIsSubmitting(true);
    try {
      if (isEdit && initialData) {
        const updatePayload: UpdateJobRequest = {
          title: title.trim(),
          location: location.trim(),
          deadline: deadline.trim(),
          description: description.trim(),
          requirements: requirements.trim(),
          benefits: benefits.trim() || undefined,
          version: initialData.version,
        };
        await onSubmit(updatePayload);
      } else {
        const createPayload: CreateJobRequest = {
          title: title.trim(),
          location: location.trim(),
          deadline: deadline.trim(),
          description: description.trim(),
          requirements: requirements.trim(),
          benefits: benefits.trim() || undefined,
        };
        await onSubmit(createPayload);
      }
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 409) {
          setIsConflict(true);
        } else if (err.status === 400 && err.details && err.details.length > 0) {
          const fieldErrors: FormErrors = {};
          err.details.forEach((d) => {
            if (d.field in fieldErrors) return;
            const viMessage = mapValidationErrorFieldToVietnamese(d.field, d.issue);
            if (d.field === "title") fieldErrors.title = viMessage;
            else if (d.field === "location") fieldErrors.location = viMessage;
            else if (d.field === "deadline") fieldErrors.deadline = viMessage;
            else if (d.field === "description") fieldErrors.description = viMessage;
            else if (d.field === "requirements") fieldErrors.requirements = viMessage;
            else if (d.field === "benefits") fieldErrors.benefits = viMessage;
            else fieldErrors.general = viMessage;
          });
          setErrors(fieldErrors);
        } else {
          setErrors({
            general: getSafeVietnameseErrorMessage(err, "Không thể lưu tin tuyển dụng. Vui lòng thử lại sau."),
          });
        }
      } else {
        setErrors({ general: "Không thể kết nối đến máy chủ. Vui lòng thử lại sau." });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="border-[#E5E3DC] bg-[#FFFFFF] shadow-sm">
      <CardContent className="p-6 sm:p-8">
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {/* Conflict 409 Alert */}
          {isConflict && (
            <div
              role="alert"
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[4px] border border-[#EEDCC3] bg-[#FAF4EB] p-4 text-xs text-[#A8752E]"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-semibold block text-[#1B1B1B]">Xung đột phiên bản dữ liệu (409)</strong>
                  <span>
                    Dữ liệu tin tuyển dụng đã được cập nhật ở nơi khác. Vui lòng tải lại dữ liệu mới nhất trước khi lưu.
                  </span>
                </div>
              </div>
              {onReload && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setIsConflict(false);
                    onReload();
                  }}
                  className="shrink-0 gap-1.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Tải lại dữ liệu mới nhất
                </Button>
              )}
            </div>
          )}

          {/* General Error Alert */}
          {errors.general && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[4px] border border-[#F3D5D2] bg-[#FDF3F2] p-4 text-xs text-[#8C2E24]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errors.general}</span>
            </div>
          )}

          {/* Title */}
          <div className="space-y-1.5">
            <label htmlFor="job-title" className="block text-xs font-semibold text-[#1B1B1B]">
              Tiêu đề công việc <span className="text-[#8C2E24]">*</span>
            </label>
            <input
              id="job-title"
              type="text"
              value={title}
              maxLength={255}
              onChange={(e) => setTitle(e.target.value)}
              disabled={isSubmitting}
              placeholder="Ví dụ: Senior Java Backend Engineer"
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? "job-title-error" : undefined}
              className={`w-full rounded-[4px] border px-3.5 py-2 text-xs text-[#1B1B1B] outline-none transition-colors placeholder:text-[#9B9B9B] ${
                errors.title
                  ? "border-[#8C2E24] focus:border-[#8C2E24] focus:ring-1 focus:ring-[#8C2E24]"
                  : "border-[#E5E3DC] focus:border-[#B23A2F] focus:ring-1 focus:ring-[#B23A2F]"
              }`}
            />
            {errors.title && (
              <p id="job-title-error" className="text-[11px] font-medium text-[#8C2E24]">
                {errors.title}
              </p>
            )}
          </div>

          {/* Grid 2 cols for Location and Deadline */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {/* Location */}
            <div className="space-y-1.5">
              <label htmlFor="job-location" className="block text-xs font-semibold text-[#1B1B1B]">
                Địa điểm làm việc <span className="text-[#8C2E24]">*</span>
              </label>
              <input
                id="job-location"
                type="text"
                value={location}
                maxLength={255}
                onChange={(e) => setLocation(e.target.value)}
                disabled={isSubmitting}
                placeholder="Ví dụ: Hà Nội, TP. Hồ Chí Minh, Remote"
                aria-invalid={Boolean(errors.location)}
                aria-describedby={errors.location ? "job-location-error" : undefined}
                className={`w-full rounded-[4px] border px-3.5 py-2 text-xs text-[#1B1B1B] outline-none transition-colors placeholder:text-[#9B9B9B] ${
                  errors.location
                    ? "border-[#8C2E24] focus:border-[#8C2E24] focus:ring-1 focus:ring-[#8C2E24]"
                    : "border-[#E5E3DC] focus:border-[#B23A2F] focus:ring-1 focus:ring-[#B23A2F]"
                }`}
              />
              {errors.location && (
                <p id="job-location-error" className="text-[11px] font-medium text-[#8C2E24]">
                  {errors.location}
                </p>
              )}
            </div>

            {/* Deadline */}
            <div className="space-y-1.5">
              <label htmlFor="job-deadline" className="block text-xs font-semibold text-[#1B1B1B]">
                Hạn nộp hồ sơ <span className="text-[#8C2E24]">*</span>
              </label>
              <input
                id="job-deadline"
                type="date"
                value={deadline}
                min={todayStr}
                onChange={(e) => setDeadline(e.target.value)}
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.deadline)}
                aria-describedby={errors.deadline ? "job-deadline-error" : undefined}
                className={`w-full rounded-[4px] border px-3.5 py-2 text-xs text-[#1B1B1B] outline-none transition-colors ${
                  errors.deadline
                    ? "border-[#8C2E24] focus:border-[#8C2E24] focus:ring-1 focus:ring-[#8C2E24]"
                    : "border-[#E5E3DC] focus:border-[#B23A2F] focus:ring-1 focus:ring-[#B23A2F]"
                }`}
              />
              {errors.deadline && (
                <p id="job-deadline-error" className="text-[11px] font-medium text-[#8C2E24]">
                  {errors.deadline}
                </p>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label htmlFor="job-description" className="block text-xs font-semibold text-[#1B1B1B]">
              Mô tả công việc <span className="text-[#8C2E24]">*</span>
            </label>
            <textarea
              id="job-description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isSubmitting}
              placeholder="Chi tiết trách nhiệm, công việc hàng ngày..."
              aria-invalid={Boolean(errors.description)}
              aria-describedby={errors.description ? "job-description-error" : undefined}
              className={`w-full rounded-[4px] border px-3.5 py-2 text-xs text-[#1B1B1B] outline-none transition-colors placeholder:text-[#9B9B9B] ${
                errors.description
                  ? "border-[#8C2E24] focus:border-[#8C2E24] focus:ring-1 focus:ring-[#8C2E24]"
                  : "border-[#E5E3DC] focus:border-[#B23A2F] focus:ring-1 focus:ring-[#B23A2F]"
              }`}
            />
            {errors.description && (
              <p id="job-description-error" className="text-[11px] font-medium text-[#8C2E24]">
                {errors.description}
              </p>
            )}
          </div>

          {/* Requirements */}
          <div className="space-y-1.5">
            <label htmlFor="job-requirements" className="block text-xs font-semibold text-[#1B1B1B]">
              Yêu cầu ứng viên <span className="text-[#8C2E24]">*</span>
            </label>
            <textarea
              id="job-requirements"
              rows={4}
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              disabled={isSubmitting}
              placeholder="Kỹ năng chuyên môn, kinh nghiệm, bằng cấp yêu cầu..."
              aria-invalid={Boolean(errors.requirements)}
              aria-describedby={errors.requirements ? "job-requirements-error" : undefined}
              className={`w-full rounded-[4px] border px-3.5 py-2 text-xs text-[#1B1B1B] outline-none transition-colors placeholder:text-[#9B9B9B] ${
                errors.requirements
                  ? "border-[#8C2E24] focus:border-[#8C2E24] focus:ring-1 focus:ring-[#8C2E24]"
                  : "border-[#E5E3DC] focus:border-[#B23A2F] focus:ring-1 focus:ring-[#B23A2F]"
              }`}
            />
            {errors.requirements && (
              <p id="job-requirements-error" className="text-[11px] font-medium text-[#8C2E24]">
                {errors.requirements}
              </p>
            )}
          </div>

          {/* Benefits */}
          <div className="space-y-1.5">
            <label htmlFor="job-benefits" className="block text-xs font-semibold text-[#1B1B1B]">
              Quyền lợi & Chế độ đãi ngộ <span className="text-[#6B6B6B] font-normal">(Tùy chọn)</span>
            </label>
            <textarea
              id="job-benefits"
              rows={3}
              value={benefits}
              onChange={(e) => setBenefits(e.target.value)}
              disabled={isSubmitting}
              placeholder="Chính sách lương thưởng, bảo hiểm, đào tạo, môi trường làm việc..."
              className="w-full rounded-[4px] border border-[#E5E3DC] px-3.5 py-2 text-xs text-[#1B1B1B] outline-none transition-colors focus:border-[#B23A2F] focus:ring-1 focus:ring-[#B23A2F] placeholder:text-[#9B9B9B]"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#F0EEEA]">
            {onCancel && (
              <Button type="button" variant="secondary" size="sm" onClick={onCancel} disabled={isSubmitting}>
                <X className="h-3.5 w-3.5 mr-1" />
                Hủy bỏ
              </Button>
            )}
            <Button type="submit" variant="primary" size="sm" disabled={isSubmitting || isConflict} className="gap-1.5">
              <Save className="h-3.5 w-3.5" />
              {isSubmitting ? "Đang lưu thông tin..." : isEdit ? "Cập nhật tin tuyển dụng" : "Đăng tin tuyển dụng"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
