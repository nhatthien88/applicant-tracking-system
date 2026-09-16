import React from "react";
import Link from "next/link";
import { JobResponse, JobStatus } from "@/types/job";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/date-utils";
import { ChevronRight, MapPin, Calendar } from "lucide-react";

interface HrJobTableProps {
  jobs: JobResponse[];
}

export function HrJobTable({ jobs }: HrJobTableProps) {
  const getStatusBadge = (status: JobStatus) => {
    switch (status) {
      case "DRAFT":
        return <Badge variant="neutral">Bản nháp</Badge>;
      case "OPEN":
        return <Badge variant="success">Đang tuyển</Badge>;
      case "PAUSED":
        return <Badge variant="warning">Tạm dừng</Badge>;
      case "CLOSED":
        return <Badge variant="neutral">Đã đóng</Badge>;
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
                Mã &amp; Tiêu đề công việc
              </th>
              <th scope="col" className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#6B6B6B]">
                Trạng thái
              </th>
              <th
                scope="col"
                className="px-4 py-3 hidden md:table-cell text-[10px] font-semibold uppercase tracking-wider text-[#6B6B6B]"
              >
                Địa điểm
              </th>
              <th
                scope="col"
                className="px-4 py-3 hidden sm:table-cell text-[10px] font-semibold uppercase tracking-wider text-[#6B6B6B]"
              >
                Hạn nộp
              </th>
              <th
                scope="col"
                className="px-4 py-3 hidden lg:table-cell text-[10px] font-semibold uppercase tracking-wider text-[#6B6B6B]"
              >
                Ngày tạo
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
            {jobs.map((job) => (
              <tr key={job.id} className="hover:bg-[#FAF9F6] transition-colors duration-150">
                <td className="px-4 py-4 sm:px-6">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#6B6B6B]">
                      <span>#{job.id}</span>
                    </div>
                    <Link
                      href={`/hr/jobs/${job.id}`}
                      className="font-medium text-[#1B1B1B] hover:text-[#B23A2F] transition-colors block line-clamp-1"
                    >
                      {job.title}
                    </Link>
                  </div>
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap">{getStatusBadge(job.jobStatus)}</td>
                <td className="px-4 py-3.5 whitespace-nowrap hidden md:table-cell">
                  <div className="flex items-center gap-1 text-[#6B6B6B]">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate max-w-[150px]">{job.location}</span>
                  </div>
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap hidden sm:table-cell">
                  <div className="flex items-center gap-1 text-[#6B6B6B]">
                    <Calendar className="h-3.5 w-3.5 shrink-0" />
                    <span>{formatDate(job.deadline)}</span>
                  </div>
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap text-[#6B6B6B] hidden lg:table-cell">
                  {formatDate(job.createdAt)}
                </td>
                <td className="px-4 py-3.5 text-right whitespace-nowrap sm:px-6">
                  <Link
                    href={`/hr/jobs/${job.id}`}
                    className="inline-flex items-center gap-1 rounded-[4px] border border-[#E5E3DC] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#1B1B1B] hover:bg-[#F7F6F2] hover:text-[#B23A2F] hover:border-[#B23A2F]/40 transition-colors"
                  >
                    <span>Quản lý</span>
                    <ChevronRight className="h-3 w-3" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
