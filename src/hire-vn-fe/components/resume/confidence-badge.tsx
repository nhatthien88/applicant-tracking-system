import React from "react";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, CheckCircle } from "lucide-react";

interface ConfidenceBadgeProps {
  confidence?: number | null;
  className?: string;
  showIcon?: boolean;
}

export function ConfidenceBadge({ confidence, className = "", showIcon = true }: ConfidenceBadgeProps) {
  if (
    confidence === undefined ||
    confidence === null ||
    typeof confidence !== "number" ||
    isNaN(confidence) ||
    !isFinite(confidence) ||
    confidence < 0 ||
    confidence > 1
  ) {
    return null;
  }

  const percent = Math.round(confidence * 100);
  const isHighConfidence = confidence >= 0.7;

  if (isHighConfidence) {
    return (
      <Badge
        variant="success"
        className={`inline-flex items-center gap-1 text-[11px] font-medium ${className}`}
        title={`Độ tin cậy trích xuất: ${percent}%`}
      >
        {showIcon && <CheckCircle className="h-3 w-3 text-[#3F6B4A]" />}
        <span>{percent}% tin cậy</span>
      </Badge>
    );
  }

  return (
    <Badge
      variant="warning"
      className={`inline-flex items-center gap-1 text-[11px] font-medium ${className}`}
      title={`Độ tin cậy trích xuất thấp (${percent}%). HR nên kiểm tra lại đoạn văn bản gốc.`}
    >
      {showIcon && <AlertTriangle className="h-3 w-3 text-[#A8752E]" />}
      <span>Độ tin cậy thấp ({percent}%)</span>
    </Badge>
  );
}
