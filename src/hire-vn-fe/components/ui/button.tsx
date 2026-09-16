import React from "react";
import { Loader2 } from "lucide-react";

export interface ButtonStyleProps {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function getButtonClassName({ variant = "primary", size = "md", className = "" }: ButtonStyleProps = {}) {
  const baseStyles =
    "inline-flex items-center justify-center font-medium transition-colors focus:outline-none focus:ring-1 focus:ring-[#B23A2F] disabled:cursor-not-allowed disabled:opacity-50 select-none";

  const variantStyles = {
    primary: "bg-[#B23A2F] text-white hover:bg-[#962F26] active:bg-[#7D261E] rounded-[4px]",
    secondary:
      "bg-[#FFFFFF] text-[#1B1B1B] border border-[#E5E3DC] hover:bg-[#EFECE6] active:bg-[#E5E3DC] rounded-[4px]",
    outline:
      "bg-transparent text-[#1B1B1B] border border-[#D4D1C7] hover:bg-[#EFECE6] active:bg-[#E5E3DC] rounded-[4px]",
    ghost: "bg-transparent text-[#3A3A3A] hover:bg-[#EFECE6] active:bg-[#E5E3DC] rounded-[4px]",
    danger: "bg-[#8C2E24] text-white hover:bg-[#72251D] active:bg-[#5C1D17] rounded-[4px]",
  };

  const sizeStyles = {
    sm: "h-8 px-3 text-xs gap-1.5",
    md: "h-9 px-4 text-sm gap-2",
    lg: "h-11 px-5 text-sm gap-2",
  };

  return `${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`.trim();
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = "", variant = "primary", size = "md", isLoading = false, disabled, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={getButtonClassName({ variant, size, className })}
        {...props}
      >
        {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />}
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";
