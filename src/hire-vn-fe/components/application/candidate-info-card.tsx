"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ApplicationCandidateSummary } from "@/types/application";
import { User, Mail, Phone, MapPin } from "lucide-react";

interface CandidateInfoCardProps {
  candidate: ApplicationCandidateSummary;
}

export function CandidateInfoCard({ candidate }: CandidateInfoCardProps) {
  return (
    <Card className="border-[#E5E3DC] bg-[#FFFFFF] shadow-sm">
      <CardHeader className="border-b border-[#E5E3DC] pb-3">
        <CardTitle className="text-sm font-bold text-[#1B1B1B] flex items-center gap-2">
          <User className="h-4 w-4 text-[#B23A2F]" />
          Thông tin ứng viên
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
          <div>
            <span className="text-[#6B6B6B] block">Họ và tên:</span>
            <span className="font-semibold text-sm text-[#1B1B1B] mt-0.5 block">
              {candidate.fullName || `Ứng viên #${candidate.id}`}
            </span>
          </div>

          <div>
            <span className="text-[#6B6B6B] block">Địa chỉ Email:</span>
            <span className="font-medium text-[#1B1B1B] mt-0.5 flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-[#6B6B6B] shrink-0" />
              {candidate.email}
            </span>
          </div>

          <div>
            <span className="text-[#6B6B6B] block">Số điện thoại:</span>
            <span className="font-medium text-[#1B1B1B] mt-0.5 flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-[#6B6B6B] shrink-0" />
              {candidate.phoneNumber || "—"}
            </span>
          </div>

          <div>
            <span className="text-[#6B6B6B] block">Địa điểm / Khu vực:</span>
            <span className="font-medium text-[#1B1B1B] mt-0.5 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#6B6B6B] shrink-0" />
              {candidate.location || "—"}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
