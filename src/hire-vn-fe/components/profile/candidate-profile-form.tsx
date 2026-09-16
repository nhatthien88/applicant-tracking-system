"use client";

import React, { useState, FormEvent } from "react";
import { UserProfileResponse, UpdateProfileRequest } from "@/types/profile";
import { updateProfile } from "@/services/profile-service";
import { ApiRequestError } from "@/services/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { getSafeVietnameseErrorMessage, mapValidationErrorFieldToVietnamese } from "@/lib/error-utils";
import { AlertCircle, CheckCircle2, Save, User, Mail, Phone, MapPin, Globe } from "lucide-react";

interface CandidateProfileFormProps {
  initialProfile: UserProfileResponse;
  onSuccess?: (updated: UserProfileResponse) => void;
}

interface FormErrors {
  fullName?: string;
  phoneNumber?: string;
  location?: string;
  personalLink?: string;
  general?: string;
}

export function CandidateProfileForm({ initialProfile, onSuccess }: CandidateProfileFormProps) {
  const [fullName, setFullName] = useState(initialProfile.fullName || "");
  const [phoneNumber, setPhoneNumber] = useState(initialProfile.phoneNumber || "");
  const [location, setLocation] = useState(initialProfile.location || "");
  const [personalLink, setPersonalLink] = useState(initialProfile.personalLink || "");

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const validateForm = (): boolean => {
    const nextErrors: FormErrors = {};

    const trimmedFullName = fullName.trim();
    if (!trimmedFullName) {
      nextErrors.fullName = "Vui lòng nhập họ và tên của bạn";
    } else if (trimmedFullName.length < 2) {
      nextErrors.fullName = "Họ và tên cần có ít nhất 2 ký tự";
    } else if (trimmedFullName.length > 255) {
      nextErrors.fullName = "Họ và tên không được vượt quá 255 ký tự";
    }

    if (phoneNumber.trim().length > 255) {
      nextErrors.phoneNumber = "Số điện thoại không được vượt quá 255 ký tự";
    }

    if (location.trim().length > 255) {
      nextErrors.location = "Địa điểm không được vượt quá 255 ký tự";
    }

    if (personalLink.trim().length > 255) {
      nextErrors.personalLink = "Liên kết cá nhân không được vượt quá 255 ký tự";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSuccessMessage(null);
    setErrors({});

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const payload: UpdateProfileRequest = {
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim() || null,
        location: location.trim() || null,
        personalLink: personalLink.trim() || null,
      };

      const updated = await updateProfile(payload);
      setIsSubmitting(false);
      setSuccessMessage("Cập nhật thông tin hồ sơ cá nhân thành công!");
      if (onSuccess) {
        onSuccess(updated);
      }
    } catch (err) {
      setIsSubmitting(false);

      if (err instanceof ApiRequestError) {
        if (err.status === 400 && err.details && err.details.length > 0) {
          const fieldErrors: FormErrors = {};
          err.details.forEach((item) => {
            const viMsg = mapValidationErrorFieldToVietnamese(item.field, item.issue);
            if (item.field === "fullName") fieldErrors.fullName = viMsg;
            else if (item.field === "phoneNumber") fieldErrors.phoneNumber = viMsg;
            else if (item.field === "location") fieldErrors.location = viMsg;
            else if (item.field === "personalLink") fieldErrors.personalLink = viMsg;
            else fieldErrors.general = viMsg;
          });
          if (
            !fieldErrors.fullName &&
            !fieldErrors.phoneNumber &&
            !fieldErrors.location &&
            !fieldErrors.personalLink &&
            !fieldErrors.general
          ) {
            fieldErrors.general = getSafeVietnameseErrorMessage(err, "Dữ liệu cập nhật không hợp lệ.");
          }
          setErrors(fieldErrors);
        } else {
          setErrors({
            general: getSafeVietnameseErrorMessage(err, "Không thể cập nhật hồ sơ cá nhân. Vui lòng thử lại sau."),
          });
        }
      } else {
        setErrors({ general: "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng." });
      }
    }
  };

  return (
    <Card className="rounded-[4px] border border-[#E5E3DC] bg-[#FFFFFF]">
      <CardHeader className="border-b border-[#E5E3DC] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-[2px] bg-[#F7F6F2] text-[#B23A2F]">
            <User className="h-4 w-4" />
          </div>
          <div>
            <CardTitle className="font-serif text-lg font-bold text-[#1B1B1B]">Hồ sơ cá nhân</CardTitle>
            <CardDescription className="text-xs text-[#6B6B6B]">
              Cập nhật thông tin liên hệ và liên kết nghề nghiệp của bạn
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6">
        {successMessage && (
          <div
            role="status"
            className="mb-5 flex items-start gap-2.5 rounded-[4px] border border-[#C6DFCE] bg-[#EBF3ED] p-3 text-xs font-medium text-[#3F6B4A]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        {errors.general && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-[4px] border border-[#EFCBC8] bg-[#F8EDED] p-3 text-xs font-medium text-[#8C2E24]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errors.general}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {/* Email - Readonly */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="profile-email" className="block text-xs font-semibold text-[#1B1B1B]">
                Địa chỉ Email
              </label>
              <span className="rounded-[2px] bg-[#EFECE6] px-1.5 py-0.5 text-[10px] font-medium text-[#6B6B6B]">
                Chỉ đọc
              </span>
            </div>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#6B6B6B]">
                <Mail className="h-3.5 w-3.5" />
              </div>
              <input
                id="profile-email"
                type="email"
                value={initialProfile.email}
                readOnly
                disabled
                className="w-full rounded-[4px] border border-[#E5E3DC] bg-[#F7F6F2] py-2 pl-9 pr-3 text-xs font-medium text-[#6B6B6B] cursor-not-allowed focus:outline-none"
              />
            </div>
            <p className="text-[11px] text-[#6B6B6B]">Email dùng để đăng nhập và nhận thông báo từ nhà tuyển dụng.</p>
          </div>

          {/* Full Name */}
          <div className="space-y-1.5">
            <Input
              label="Họ và tên"
              id="fullName"
              name="fullName"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={isSubmitting}
              placeholder="Nguyễn Văn A"
              error={errors.fullName}
            />
          </div>

          {/* Phone Number */}
          <div className="space-y-1.5">
            <label htmlFor="phoneNumber" className="block text-xs font-semibold text-[#1B1B1B]">
              Số điện thoại
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#6B6B6B]">
                <Phone className="h-3.5 w-3.5" />
              </div>
              <input
                id="phoneNumber"
                name="phoneNumber"
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                disabled={isSubmitting}
                placeholder="0912345678"
                className={`w-full rounded-[4px] border py-2 pl-9 pr-3 text-xs text-[#1B1B1B] transition focus:outline-none focus:ring-1 ${
                  errors.phoneNumber
                    ? "border-[#8C2E24] bg-[#F8EDED]/30 focus:ring-[#8C2E24]"
                    : "border-[#E5E3DC] bg-[#FFFFFF] focus:border-[#B23A2F] focus:ring-[#B23A2F]"
                }`}
              />
            </div>
            {errors.phoneNumber && <p className="text-xs font-medium text-[#8C2E24]">{errors.phoneNumber}</p>}
          </div>

          {/* Location */}
          <div className="space-y-1.5">
            <label htmlFor="location" className="block text-xs font-semibold text-[#1B1B1B]">
              Địa điểm / Nơi sinh sống
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#6B6B6B]">
                <MapPin className="h-3.5 w-3.5" />
              </div>
              <input
                id="location"
                name="location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                disabled={isSubmitting}
                placeholder="Hà Nội, Việt Nam"
                className={`w-full rounded-[4px] border py-2 pl-9 pr-3 text-xs text-[#1B1B1B] transition focus:outline-none focus:ring-1 ${
                  errors.location
                    ? "border-[#8C2E24] bg-[#F8EDED]/30 focus:ring-[#8C2E24]"
                    : "border-[#E5E3DC] bg-[#FFFFFF] focus:border-[#B23A2F] focus:ring-[#B23A2F]"
                }`}
              />
            </div>
            {errors.location && <p className="text-xs font-medium text-[#8C2E24]">{errors.location}</p>}
          </div>

          {/* Personal Link */}
          <div className="space-y-1.5">
            <label htmlFor="personalLink" className="block text-xs font-semibold text-[#1B1B1B]">
              Liên kết cá nhân (LinkedIn / Portfolio / GitHub)
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#6B6B6B]">
                <Globe className="h-3.5 w-3.5" />
              </div>
              <input
                id="personalLink"
                name="personalLink"
                type="url"
                value={personalLink}
                onChange={(e) => setPersonalLink(e.target.value)}
                disabled={isSubmitting}
                placeholder="https://linkedin.com/in/nguyenvana"
                className={`w-full rounded-[4px] border py-2 pl-9 pr-3 text-xs text-[#1B1B1B] transition focus:outline-none focus:ring-1 ${
                  errors.personalLink
                    ? "border-[#8C2E24] bg-[#F8EDED]/30 focus:ring-[#8C2E24]"
                    : "border-[#E5E3DC] bg-[#FFFFFF] focus:border-[#B23A2F] focus:ring-[#B23A2F]"
                }`}
              />
            </div>
            {errors.personalLink && <p className="text-xs font-medium text-[#8C2E24]">{errors.personalLink}</p>}
          </div>

          {/* Submit Action */}
          <div className="pt-3 flex justify-end">
            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isSubmitting}
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5"
            >
              <Save className="h-4 w-4" />
              <span>Lưu thay đổi</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
