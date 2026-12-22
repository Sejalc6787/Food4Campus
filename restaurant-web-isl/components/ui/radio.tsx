"use client";

import { forwardRef } from "react";

interface RadioOption {
  value: string;
  label: string;
  description?: string;
}

interface RadioGroupProps {
  name: string;
  options: RadioOption[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
  error?: string;
  direction?: "horizontal" | "vertical";
  disabled?: boolean;
  className?: string;
}

export function RadioGroup({
  name,
  options,
  value,
  onChange,
  label,
  error,
  direction = "vertical",
  disabled,
  className = "",
}: RadioGroupProps) {
  return (
    <fieldset className={className} disabled={disabled}>
      {label && <legend className="text-sm font-medium text-text-primary mb-2">{label}</legend>}
      <div className={`flex ${direction === "horizontal" ? "flex-row gap-4" : "flex-col gap-2"}`}>
        {options.map((option) => (
          <label
            key={option.value}
            className={`flex items-start gap-3 ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="mt-0.5 h-4 w-4 border-border-light text-primary focus:ring-primary/40"
              disabled={disabled}
            />
            <div>
              <p className="text-sm font-medium text-text-primary">{option.label}</p>
              {option.description && (
                <p className="text-xs text-text-secondary mt-0.5">{option.description}</p>
              )}
            </div>
          </label>
        ))}
      </div>
      {error && <p className="text-xs text-danger mt-1">{error}</p>}
    </fieldset>
  );
}
