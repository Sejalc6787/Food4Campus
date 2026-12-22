"use client";

import { forwardRef, type InputHTMLAttributes } from "react";

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string;
  description?: string;
  error?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, description, error, className = "", ...props }, ref) => (
    <label className={`flex items-start gap-3 ${props.disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"} ${className}`}>
      <input
        ref={ref}
        type="checkbox"
        className="mt-0.5 h-4 w-4 rounded border-border-light text-primary focus:ring-primary/40 cursor-pointer"
        {...props}
      />
      {(label || description) && (
        <div>
          {label && <p className="text-sm font-medium text-text-primary">{label}</p>}
          {description && <p className="text-xs text-text-secondary mt-0.5">{description}</p>}
          {error && <p className="text-xs text-danger mt-0.5">{error}</p>}
        </div>
      )}
    </label>
  )
);
Checkbox.displayName = "Checkbox";
