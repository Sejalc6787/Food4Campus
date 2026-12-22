"use client";

import { forwardRef, type InputHTMLAttributes } from "react";
import { Calendar } from "lucide-react";

interface DatePickerProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string;
  error?: string;
}

export const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>(
  ({ label, error, className = "", ...props }, ref) => (
    <div className={className}>
      {label && <label className="block text-sm font-medium text-text-primary mb-1">{label}</label>}
      <div className="relative">
        <input
          ref={ref}
          type="date"
          className={`w-full px-3 py-2 text-sm rounded-lg border transition-colors outline-none pr-9 ${
            error
              ? "border-danger focus:border-danger focus:ring-1 focus:ring-danger/20"
              : "border-border-light focus:border-primary focus:ring-1 focus:ring-primary/20"
          } ${props.disabled ? "bg-bg-light opacity-60 cursor-not-allowed" : "bg-surface-light"}`}
          {...props}
        />
        <Calendar size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
      </div>
      {error && <p className="text-xs text-danger mt-1">{error}</p>}
    </div>
  )
);
DatePicker.displayName = "DatePicker";

interface DateRangePickerProps {
  label?: string;
  startDate: string;
  endDate: string;
  onStartChange: (value: string) => void;
  onEndChange: (value: string) => void;
  error?: string;
  className?: string;
}

export function DateRangePicker({
  label,
  startDate,
  endDate,
  onStartChange,
  onEndChange,
  error,
  className = "",
}: DateRangePickerProps) {
  return (
    <div className={className}>
      {label && <label className="block text-sm font-medium text-text-primary mb-1">{label}</label>}
      <div className="flex items-center gap-2">
        <input
          type="date"
          value={startDate}
          onChange={(e) => onStartChange(e.target.value)}
          className="flex-1 px-3 py-2 text-sm rounded-lg border border-border-light focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none bg-surface-light"
        />
        <span className="text-xs text-text-secondary">to</span>
        <input
          type="date"
          value={endDate}
          onChange={(e) => onEndChange(e.target.value)}
          min={startDate}
          className="flex-1 px-3 py-2 text-sm rounded-lg border border-border-light focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none bg-surface-light"
        />
      </div>
      {error && <p className="text-xs text-danger mt-1">{error}</p>}
    </div>
  );
}

interface TimePickerProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string;
  error?: string;
}

export const TimePicker = forwardRef<HTMLInputElement, TimePickerProps>(
  ({ label, error, className = "", ...props }, ref) => (
    <div className={className}>
      {label && <label className="block text-sm font-medium text-text-primary mb-1">{label}</label>}
      <input
        ref={ref}
        type="time"
        className={`w-full px-3 py-2 text-sm rounded-lg border transition-colors outline-none ${
          error
            ? "border-danger focus:border-danger focus:ring-1 focus:ring-danger/20"
            : "border-border-light focus:border-primary focus:ring-1 focus:ring-primary/20"
        } bg-surface-light`}
        {...props}
      />
      {error && <p className="text-xs text-danger mt-1">{error}</p>}
    </div>
  )
);
TimePicker.displayName = "TimePicker";
