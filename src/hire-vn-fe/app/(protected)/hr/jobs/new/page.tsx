"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RoleGuard } from "@/components/auth/role-guard";
import { HrJobForm } from "@/components/job/hr-job-form";
import { createHrJob } from "@/services/job-service";
import { CreateJobRequest, UpdateJobRequest } from "@/types/job";
import { ArrowLeft } from "lucide-react";

export default function NewHrJobPage() {
  const router = useRouter();

  const handleCreate = async (data: CreateJobRequest | UpdateJobRequest) => {
    const created = await createHrJob(data as CreateJobRequest);
    router.push(`/hr/jobs/${created.id}`);
  };

  return (
    <RoleGuard allowedRoles={["HR"]}>
      <div className="flex flex-col">
        <main className="px-6 py-6">
          {/* Breadcrumb Navigation */}
          <div className="mb-6">
            <Link
              href="/hr/jobs"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B6B6B] hover:text-[#B23A2F] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Quay lại danh sách tin tuyển dụng
            </Link>
          </div>

          {/* Page Heading */}
          <div className="mb-6">
            <h1 className="font-serif text-2xl font-bold tracking-normal text-[#1B1B1B]">Tạo tin tuyển dụng mới</h1>
            <p className="mt-1 text-xs text-[#6B6B6B]">
              Điền đầy đủ thông tin vị trí tuyển dụng để bắt đầu tiếp nhận hồ sơ ứng viên
            </p>
          </div>

          {/* Job Form */}
          <HrJobForm onSubmit={handleCreate} onCancel={() => router.push("/hr/jobs")} />
        </main>
      </div>
    </RoleGuard>
  );
}
