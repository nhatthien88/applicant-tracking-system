"use client";

import React, { useState } from "react";
import { CreateStaffUserRequest, StaffRole } from "@/types/admin";
import { createStaffUser } from "@/services/admin-service";
import { ApiRequestError } from "@/services/api";
import { mapValidationErrorFieldToVietnamese } from "@/lib/error-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserPlus, AlertCircle, Loader2, X } from "lucide-react";

interface CreateStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface FormErrors {
  fullName?: string;
  email?: string;
  password?: string;
  role?: string;
}

function mapCreateStaffError(err: unknown): string {
  if (err instanceof ApiRequestError) {
    const code = err.code?.toUpperCase() || "";
    if (err.status === 409 || code === "CONFLICT") {
      return "Email này đã được sử dụng trong hệ thống. Vui lòng sử dụng địa chỉ email khác.";
    }
    if (err.status === 403 || code === "ACCESS_DENIED" || code === "FORBIDDEN") {
      return "Bạn không có quyền quản trị để thực hiện thao tác này.";
    }
    if (err.status === 400 || code === "VALIDATION_FAILED" || code === "BAD_REQUEST") {
      return "Dữ liệu tạo tài khoản không hợp lệ. Vui lòng kiểm tra lại thông tin.";
    }
    if (err.message && /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(err.message)) {
      return err.message;
    }
  }
  return "Không thể kết nối đến máy chủ. Vui lòng thử lại sau.";
}

export function CreateStaffModal({ isOpen, onClose, onSuccess }: CreateStaffModalProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<StaffRole>("HR");
  const [errors, setErrors] = useState<FormErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const resetForm = () => {
    setFullName("");
    setEmail("");
    setPassword("");
    setRole("HR");
    setErrors({});
    setApiError(null);
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetForm();
    onClose();
  };

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      nextErrors.fullName = "Họ và tên không được để trống.";
    }

    if (!trimmedEmail) {
      nextErrors.email = "Email không được để trống.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = "Địa chỉ email không đúng định dạng.";
    }

    if (!password) {
      nextErrors.password = "Mật khẩu không được để trống.";
    } else if (password.length < 8 || password.length > 72) {
      nextErrors.password = "Mật khẩu phải từ 8 đến 72 ký tự.";
    }

    if (role !== "HR" && role !== "INTERVIEWER") {
      nextErrors.role = "Vai trò nhân sự không hợp lệ.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setApiError(null);
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const payload: CreateStaffUserRequest = {
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
      };

      await createStaffUser(payload);
      setIsSubmitting(false);
      resetForm();
      onSuccess();
    } catch (err) {
      setIsSubmitting(false);
      if (err instanceof ApiRequestError && err.status === 400 && err.details && err.details.length > 0) {
        const fieldErrors: FormErrors = {};
        err.details.forEach((item) => {
          const viMessage = mapValidationErrorFieldToVietnamese(item.field, item.issue);
          if (item.field === "fullName") fieldErrors.fullName = viMessage;
          else if (item.field === "email") fieldErrors.email = viMessage;
          else if (item.field === "password") fieldErrors.password = viMessage;
          else if (item.field === "role") fieldErrors.role = viMessage;
        });
        setErrors(fieldErrors);
      }
      setApiError(mapCreateStaffError(err));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-staff-modal-title"
    >
      <div className="w-full max-w-lg rounded-[8px] border border-[#E5E3DC] bg-[#FFFFFF] p-6 shadow-xl space-y-5">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#E5E3DC] pb-3">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-[#B23A2F]" />
            <h2 id="create-staff-modal-title" className="font-serif text-lg font-bold text-[#1B1B1B]">
              Tạo tài khoản nhân sự
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="rounded-[4px] p-1 text-[#6B6B6B] hover:bg-[#FAF9F6] hover:text-[#1B1B1B] transition-colors"
            aria-label="Đóng cửa sổ"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {apiError && (
          <div className="flex items-start gap-2.5 rounded-[4px] border border-[#EFCBC8] bg-[#F8EDED] p-3 text-xs text-[#8C2E24]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <p>{apiError}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* Họ và tên */}
          <div className="space-y-1">
            <label htmlFor="staff-fullname" className="block text-xs font-semibold text-[#1B1B1B]">
              Họ và tên <span className="text-[#8C2E24]">*</span>
            </label>
            <Input
              id="staff-fullname"
              type="text"
              value={fullName}
              maxLength={255}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ví dụ: Nguyễn Văn Quản Trị"
              disabled={isSubmitting}
              className={errors.fullName ? "border-[#8C2E24] focus:border-[#8C2E24] focus:ring-[#8C2E24]" : ""}
            />
            {errors.fullName && <p className="text-[11px] text-[#8C2E24]">{errors.fullName}</p>}
          </div>

          {/* Email */}
          <div className="space-y-1">
            <label htmlFor="staff-email" className="block text-xs font-semibold text-[#1B1B1B]">
              Địa chỉ Email <span className="text-[#8C2E24]">*</span>
            </label>
            <Input
              id="staff-email"
              type="email"
              value={email}
              maxLength={255}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="hr.staff@hirevn.com"
              disabled={isSubmitting}
              className={errors.email ? "border-[#8C2E24] focus:border-[#8C2E24] focus:ring-[#8C2E24]" : ""}
            />
            {errors.email && <p className="text-[11px] text-[#8C2E24]">{errors.email}</p>}
          </div>

          {/* Mật khẩu */}
          <div className="space-y-1">
            <label htmlFor="staff-password" className="block text-xs font-semibold text-[#1B1B1B]">
              Mật khẩu khởi tạo <span className="text-[#8C2E24]">*</span>
            </label>
            <Input
              id="staff-password"
              type="password"
              value={password}
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 8 ký tự"
              disabled={isSubmitting}
              className={errors.password ? "border-[#8C2E24] focus:border-[#8C2E24] focus:ring-[#8C2E24]" : ""}
            />
            {errors.password && <p className="text-[11px] text-[#8C2E24]">{errors.password}</p>}
          </div>

          {/* Vai trò */}
          <div className="space-y-1">
            <label htmlFor="staff-role" className="block text-xs font-semibold text-[#1B1B1B]">
              Vai trò nhân sự <span className="text-[#8C2E24]">*</span>
            </label>
            <select
              id="staff-role"
              value={role}
              onChange={(e) => setRole(e.target.value as StaffRole)}
              disabled={isSubmitting}
              className="w-full rounded-[4px] border border-[#E5E3DC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1B1B1B] focus:border-[#B23A2F] focus:outline-none focus:ring-1 focus:ring-[#B23A2F] disabled:cursor-not-allowed disabled:bg-[#FAF9F6]"
            >
              <option value="HR">Chuyên viên tuyển dụng (HR)</option>
              <option value="INTERVIEWER">Giám khảo phỏng vấn (Interviewer)</option>
            </select>
            {errors.role && <p className="text-[11px] text-[#8C2E24]">{errors.role}</p>}
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E5E3DC]">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleClose}
              disabled={isSubmitting}
              className="text-xs text-[#3A3A3A]"
            >
              Hủy bỏ
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isSubmitting}
              className="gap-1.5 bg-[#B23A2F] hover:bg-[#963127] text-white border-none text-xs"
            >
              {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {isSubmitting ? "Đang tạo tài khoản..." : "Tạo tài khoản"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
