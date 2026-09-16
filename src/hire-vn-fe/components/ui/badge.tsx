import React from "react";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "neutral" | "success" | "warning" | "error" | "accent";
}

export function Badge({ className = "", variant = "neutral", children, ...props }: BadgeProps) {
  const variantStyles = {
    neutral: "bg-[#F0EEEA] text-[#6B6B6B] border-[#DFDCD5]",
    success: "bg-[#EDF3EE] text-[#3F6B4A] border-[#D5E4D8]",
    warning: "bg-[#FAF4EB] text-[#A8752E] border-[#EEDCC3]",
    error: "bg-[#F8EDED] text-[#8C2E24] border-[#EFCBC8]",
    accent: "bg-[#F7ECEB] text-[#B23A2F] border-[#ECC8C4]",
  };

  return (
    <span
      className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium border ${variantStyles[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
