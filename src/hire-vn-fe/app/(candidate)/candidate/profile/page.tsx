"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { CandidateProfileForm } from "@/components/profile/candidate-profile-form";
import { LoadingState, ErrorState } from "@/components/ui/status-display";
import { getProfile } from "@/services/profile-service";
import { UserProfileResponse } from "@/types/profile";
import { getSafeVietnameseErrorMessage } from "@/lib/error-utils";
import { ArrowLeft, UserCircle2 } from "lucide-react";

export default function CandidateProfilePage() {
  const [profile, setProfile] = useState<UserProfileResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    let isSubscribed = true;
    const controller = new AbortController();

    getProfile(controller.signal)
      .then((data) => {
        if (!isSubscribed) return;
        setProfile(data);
        setError(null);
        setIsLoading(false);
      })
      .catch((err) => {
        if (!isSubscribed) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (err instanceof Error && err.name === "AbortError") return;
        setError(getSafeVietnameseErrorMessage(err, "Không thể tải thông tin hồ sơ cá nhân. Vui lòng thử lại sau."));
        setIsLoading(false);
      });

    return () => {
      isSubscribed = false;
      controller.abort();
    };
  }, [refreshTrigger]);

  const handleRetry = () => {
    setIsLoading(true);
    setError(null);
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <div className="flex flex-col">
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Breadcrumb & Navigation */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/jobs"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B6B6B] hover:text-[#1B1B1B] transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Quay lại Việc làm</span>
          </Link>
        </div>

        {/* Page Title */}
        <div className="mb-6 border-b border-[#E5E3DC] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[4px] bg-[#FFFFFF] border border-[#E5E3DC] text-[#B23A2F]">
              <UserCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-serif text-2xl font-bold text-[#1B1B1B]">Cài đặt hồ sơ cá nhân</h1>
              <p className="mt-0.5 text-xs text-[#6B6B6B]">
                Thông tin hồ sơ được sử dụng để liên lạc khi bạn nộp đơn ứng tuyển các vị trí việc làm
              </p>
            </div>
          </div>
        </div>

        {/* Content Area */}
        {isLoading && <LoadingState message="Đang tải thông tin hồ sơ cá nhân..." />}

        {!isLoading && error && <ErrorState message={error} onRetry={handleRetry} />}

        {!isLoading && !error && profile && (
          <CandidateProfileForm
            initialProfile={profile}
            onSuccess={(updated) => {
              setProfile(updated);
            }}
          />
        )}
      </main>
    </div>
  );
}
