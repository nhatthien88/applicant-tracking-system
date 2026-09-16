import React from "react";
import { MatchCategory } from "@/types/matching";
import { Sparkles, CheckCircle2, AlertCircle } from "lucide-react";

interface MatchingScoreBadgeProps {
  score: number;
  category: MatchCategory;
  showCategoryLabel?: boolean;
  className?: string;
}

export function MatchingScoreBadge({
  score,
  category,
  showCategoryLabel = true,
  className = "",
}: MatchingScoreBadgeProps) {
  const roundedScore = Math.round(score);

  const getCategoryConfig = (cat: MatchCategory) => {
    switch (cat) {
      case "STRONG_MATCH":
        return {
          label: "Khớp mạnh",
          containerClasses: "bg-[#EDF3EE] text-[#3F6B4A] border-[#D5E4D8]",
          scoreClasses: "text-[#3F6B4A]",
          icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#3F6B4A]" />,
        };
      case "POTENTIAL_MATCH":
        return {
          label: "Tiềm năng",
          containerClasses: "bg-[#FAF4EB] text-[#A8752E] border-[#EEDCC3]",
          scoreClasses: "text-[#A8752E]",
          icon: <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#A8752E]" />,
        };
      case "LOW_MATCH":
      default:
        return {
          label: "Chưa phù hợp",
          containerClasses: "bg-[#F0EEEA] text-[#6B6B6B] border-[#DFDCD5]",
          scoreClasses: "text-[#6B6B6B]",
          icon: <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#6B6B6B]" />,
        };
    }
  };

  const config = getCategoryConfig(category);

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium border transition-colors ${config.containerClasses} ${className}`}
    >
      {config.icon}
      <span className="font-semibold">{roundedScore}%</span>
      {showCategoryLabel && (
        <>
          <span className="text-gray-300">·</span>
          <span>{config.label}</span>
        </>
      )}
    </div>
  );
}
