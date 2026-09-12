import React from "react";
import Link from "next/link";
import { HrApplicationSummaryResponse, ApplicationStatus } from "@/types/application";
import { Badge } from "@/components/ui/badge";
import { getButtonClassName } from "@/components/ui/button";
import { formatDateTime } from "@/lib/date-utils";
import { ChevronRight, FileText, Mail, User } from "lucide-react";

interface HrApplicationTableProps {
  jobId: number;
  applications: HrApplicationSummaryResponse[];
}

export function HrApplicationTable({ jobId, applications }: HrApplicationTableProps) {
  const getStatusBadge = (status: ApplicationStatus) => {
    switch (status) {
      case "PENDING":
        return <Badge variant="neutral">Chờ xử lý</Badge>;
      case "ACCEPTED":
        return <Badge variant="success">Được chấp nhận</Badge>;
      case "REJECTED":
        return <Badge variant="error">Bị từ chối</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  return (
    <div className="overflow-hidden rounded-[4px] border border-[#E5E3DC] bg-[#FFFFFF] shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-[#3A3A3A]">
          <thead className="border-b-2 border-[#E5E3DC] bg-[#FAF9F6]">
            <tr>
              <th
                scope="col"
                className="px-4 py-3 sm:px-6 text-[10px] font-semibold uppercase tracking-wider text-[#6B6B6B]"
              >
                Mã &amp; Ứng viên
              </th>
              <th scope="col" className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#6B6B6B]">
                Tệp CV đính kèm
              </th>
              <th scope="col" className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#6B6B6B]">
                Trạng thái đơn
              </th>
              <th
                scope="col"
                className="px-4 py-3 hidden md:table-cell text-[10px] font-semibold uppercase tracking-wider text-[#6B6B6B]"
              >
                Ngày nộp
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-right sm:px-6 text-[10px] font-semibold uppercase tracking-wider text-[#6B6B6B]"
              >
                Thao tác
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0EEEA]">
            {applications.map((app) => {
              const displayName = app.candidateFullName?.trim() || `Ứng viên #${app.candidateId}`;

              return (
                <tr key={app.id} className="hover:bg-[#FAF9F6] transition-colors duration-150">
                  <td className="px-4 py-3.5 sm:px-6">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-[#6B6B6B]">#{app.id}</span>
                        <span className="font-medium text-[#1B1B1B] flex items-center gap-1">
                          <User className="h-3 w-3 text-[#6B6B6B]" />
                          {displayName}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-[#6B6B6B]">
                        <Mail className="h-3 w-3 shrink-0" />
                        <span className="truncate max-w-[200px]">{app.candidateEmail}</span>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-1.5 text-xs text-[#3A3A3A]">
                      <FileText className="h-3.5 w-3.5 text-[#B23A2F] shrink-0" />
                      <span className="font-medium truncate max-w-[180px] sm:max-w-[240px]">{app.resumeFileName}</span>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">{getStatusBadge(app.status)}</td>

                  <td className="px-4 py-3.5 whitespace-nowrap text-[#6B6B6B] hidden md:table-cell">
                    {formatDateTime(app.createdAt)}
                  </td>

                  <td className="px-4 py-3.5 text-right whitespace-nowrap sm:px-6">
                    <Link
                      href={`/hr/jobs/${jobId}/applications/${app.id}`}
                      className={getButtonClassName({
                        variant: "secondary",
                        size: "sm",
                        className: "gap-1 text-xs px-2.5 h-7",
                      })}
                    >
                      <span>Xem chi tiết</span>
                      <ChevronRight className="h-3 w-3" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
