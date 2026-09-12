import React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  hideRequiredIndicator?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = "", label, error, helperText, required, hideRequiredIndicator = false, id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-xs font-medium text-[#1B1B1B]">
            {label}
            {required && !hideRequiredIndicator && (
              <>
                {" "}
                <span className="text-[#8C2E24]" aria-hidden="true">
                  *
                </span>
              </>
            )}
          </label>
        )}
        <input
          id={inputId}
          ref={ref}
          required={required}
          className={`block w-full rounded-[4px] border bg-[#FFFFFF] px-3 py-2 text-sm text-[#1B1B1B] placeholder-[#6B6B6B] transition-colors focus:outline-none focus:ring-1 ${
            error
              ? "border-[#8C2E24] bg-[#F8EDED]/40 focus:border-[#8C2E24] focus:ring-[#8C2E24]"
              : "border-[#E5E3DC] focus:border-[#B23A2F] focus:ring-[#B23A2F]"
          } disabled:cursor-not-allowed disabled:bg-[#F0EEEA] disabled:text-[#6B6B6B] ${className}`}
          {...props}
        />
        {error ? (
          <p className="text-xs text-[#8C2E24]" id={inputId ? `${inputId}-error` : undefined}>
            {error}
          </p>
        ) : helperText ? (
          <p className="text-xs text-[#6B6B6B]">{helperText}</p>
        ) : null}
      </div>
    );
  },
);

Input.displayName = "Input";
