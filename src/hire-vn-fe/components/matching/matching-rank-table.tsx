"use client";

import React from "react";
import Link from "next/link";
import { MatchResultResponse } from "@/types/matching";
import { MatchingScoreBadge } from "./matching-score-badge";
import { Button, getButtonClassName } from "@/components/ui/button";
import { Sparkles, Eye, Trophy } from "lucide-react";

interface MatchingRankTableProps {
  jobId: number;
  matches: MatchResultResponse[];
  onViewExplanation: (match: MatchResultResponse) => void;
}

export function MatchingRankTable({ jobId, matches, onViewExplanation }: MatchingRankTableProps) {
  const getRankBadge = (rank: number) => {
    if (rank === 1) {
      return (
        <span className="inline-flex items-center gap-1 rounded bg-[#FAF4EB] px-2 py-0.5 text-xs font-bold text-[#A8752E] border border-[#EEDCC3]">
          <Trophy className="h-3 w-3 text-[#A8752E]" />
          #1
        </span>
      );
    }
    if (rank === 2) {
      return (
        <span className="inline-flex items-center rounded bg-[#F0EEEA] px-2 py-0.5 text-xs font-bold text-[#1B1B1B] border border-[#DFDCD5]">
          #2
        </span>
      );
    }
    if (rank === 3) {
      return (
        <span className="inline-flex items-center rounded bg-[#F7F6F2] px-2 py-0.5 text-xs font-bold text-[#6B6B6B] border border-[#E5E3DC]">
          #3
        </span>
      );
    }
    return <span className="text-xs font-medium text-[#6B6B6B]">#{rank}</span>;
  };

  return (
    <div className="overflow-x-auto rounded-lg border border-[#E5E3DC] bg-[#FFFFFF] shadow-sm">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-[#E5E3DC] bg-[#F7F6F2] text-[#6B6B6B]">
            <th className="py-3 px-4 font-semibold w-16 text-center">Hạng</th>
            <th className="py-3 px-4 font-semibold min-w-[180px]">Ứng viên</th>
            <th className="py-3 px-4 font-semibold min-w-[140px]">Điểm phù hợp</th>
            <th className="py-3 px-4 font-semibold text-center w-24">Kỹ năng</th>
            <th className="py-3 px-4 font-semibold text-center w-24">Kinh nghiệm</th>
            <th className="py-3 px-4 font-semibold text-center w-24">Học vấn</th>
            <th className="py-3 px-4 font-semibold text-right min-w-[160px]">Thao tác</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F0EEEA]">
          {matches.map((match) => {
            const candidateName = match.candidateFullName || `Ứng viên #${match.candidateId}`;

            return (
              <tr key={match.applicationId} className="hover:bg-[#FAF9F5] transition-colors">
                {/* Rank */}
                <td className="py-3.5 px-4 text-center">{getRankBadge(match.rank)}</td>

                {/* Candidate Info */}
                <td className="py-3.5 px-4">
                  <div className="font-semibold text-[#1B1B1B]">{candidateName}</div>
                  <div className="text-[11px] text-[#6B6B6B]">Mã đơn: #{match.applicationId}</div>
                </td>

                {/* Overall Score */}
                <td className="py-3.5 px-4">
                  <MatchingScoreBadge score={match.overallScore} category={match.matchCategory} />
                </td>

                {/* Skills Score */}
                <td className="py-3.5 px-4 text-center font-medium text-[#1B1B1B]">{Math.round(match.skillsScore)}%</td>

                {/* Experience Score */}
                <td className="py-3.5 px-4 text-center font-medium text-[#1B1B1B]">
                  {Math.round(match.experienceScore)}%
                </td>

                {/* Education Score */}
                <td className="py-3.5 px-4 text-center font-medium text-[#1B1B1B]">
                  {Math.round(match.educationScore)}%
                </td>

                {/* Actions */}
                <td className="py-3.5 px-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => onViewExplanation(match)}
                      className="gap-1 text-xs text-[#3A3A3A]"
                    >
                      <Sparkles className="h-3 w-3 text-[#B23A2F]" />
                      Chi tiết điểm
                    </Button>

                    <Link
                      href={`/hr/jobs/${jobId}/applications/${match.applicationId}`}
                      className={getButtonClassName({
                        variant: "secondary",
                        size: "sm",
                        className: "gap-1 text-xs text-[#3A3A3A]",
                      })}
                    >
                      <Eye className="h-3 w-3" />
                      Xem đơn
                    </Link>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
