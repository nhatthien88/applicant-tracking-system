"use client";

import React, { useState, FormEvent, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { ApiRequestError } from "@/services/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { getSafeVietnameseErrorMessage, mapValidationErrorFieldToVietnamese } from "@/lib/error-utils";
import { AlertCircle } from "lucide-react";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{
    fullName?: string;
    email?: string;
    password?: string;
    general?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { register } = useAuth();
  const router = useRouter();
  const [, startTransition] = useTransition();

  const validateForm = (): boolean => {
    const newErrors: { fullName?: string; email?: string; password?: string } = {};

    if (!fullName.trim()) {
      newErrors.fullName = "Vui lòng nhập họ và tên của bạn";
    } else if (fullName.trim().length < 2) {
      newErrors.fullName = "Họ và tên cần có ít nhất 2 ký tự";
    }

    if (!email.trim()) {
      newErrors.email = "Vui lòng nhập địa chỉ email";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = "Địa chỉ email không đúng định dạng";
    }

    if (!password) {
      newErrors.password = "Vui lòng nhập mật khẩu";
    } else if (password.length < 8) {
      newErrors.password = "Mật khẩu phải có ít nhất 8 ký tự";
    } else if (password.length > 72) {
      newErrors.password = "Mật khẩu không được vượt quá 72 ký tự";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      });

      startTransition(() => {
        router.push("/jobs");
      });
    } catch (err) {
      setIsSubmitting(false);

      if (err instanceof ApiRequestError) {
        if (err.status === 409) {
          setErrors({ email: "Địa chỉ email này đã được đăng ký. Vui lòng đăng nhập hoặc dùng email khác." });
        } else if (err.status === 400 && err.details && err.details.length > 0) {
          const fieldErrors: { fullName?: string; email?: string; password?: string; general?: string } = {};
          err.details.forEach((item) => {
            const viMessage = mapValidationErrorFieldToVietnamese(item.field, item.issue);
            if (item.field === "fullName") fieldErrors.fullName = viMessage;
            else if (item.field === "email") fieldErrors.email = viMessage;
            else if (item.field === "password") fieldErrors.password = viMessage;
          });
          if (!fieldErrors.fullName && !fieldErrors.email && !fieldErrors.password) {
            fieldErrors.general = getSafeVietnameseErrorMessage(err, "Dữ liệu đăng ký không hợp lệ.");
          }
          setErrors(fieldErrors);
        } else {
          setErrors({
            general: getSafeVietnameseErrorMessage(err, "Đã có lỗi xảy ra khi đăng ký. Vui lòng thử lại sau."),
          });
        }
      } else {
        setErrors({ general: "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng." });
      }
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F7F6F2] px-5 py-8 sm:px-6 sm:py-12">
      <div className="w-full max-w-[460px]">
        {/* Main Card */}
        <div className="relative overflow-hidden rounded-[4px] border border-[#E5E3DC] bg-[#FFFFFF] p-6 sm:p-8 shadow-xs">
          {/* Top red accent line */}
          <div className="absolute top-0 left-0 right-0 h-[3px] bg-[#B23A2F]" />

          {/* Form Header */}
          <div className="mb-6 border-b border-[#E5E3DC] pb-4">
            <h1 className="font-serif text-2xl font-bold text-[#1B1B1B]">Đăng ký</h1>
          </div>

          {/* Error alert */}
          {errors.general && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-[4px] border border-[#EFCBC8] bg-[#F8EDED] p-3 text-xs font-medium text-[#8C2E24]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errors.general}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              label="Họ và tên"
              id="fullName"
              name="fullName"
              type="text"
              autoComplete="name"
              required
              hideRequiredIndicator
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={isSubmitting}
              placeholder="Nhập họ và tên của bạn"
              error={errors.fullName}
            />

            <Input
              label="Email"
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              hideRequiredIndicator
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
              placeholder="Nhập email của bạn"
              error={errors.email}
            />

            <Input
              label="Mật khẩu"
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              hideRequiredIndicator
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isSubmitting}
              placeholder="Nhập mật khẩu của bạn"
              error={errors.password}
            />

            <div className="pt-2">
              <Button type="submit" variant="primary" size="md" isLoading={isSubmitting} className="w-full">
                Tạo tài khoản ứng viên
              </Button>
            </div>
          </form>

          {/* Switch to Login */}
          <div className="mt-6 border-t border-[#E5E3DC] pt-4 text-center text-xs text-[#6B6B6B]">
            Đã có tài khoản?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#B23A2F] hover:underline focus:outline-none focus-visible:ring-1 focus-visible:ring-[#B23A2F]"
            >
              Đăng nhập ngay
            </Link>
          </div>
        </div>

        {/* Back to Home Link */}
        <div className="mt-6 text-center">
          <Link
            href="/"
            className="text-xs text-[#6B6B6B] hover:text-[#1B1B1B] hover:underline focus:outline-none focus-visible:ring-1 focus-visible:ring-[#B23A2F]"
          >
            Quay lại trang chủ
          </Link>
        </div>
      </div>
    </main>
  );
}
