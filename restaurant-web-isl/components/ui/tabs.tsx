"use client";

import { useState, type ReactNode } from "react";

interface Tab {
  value: string;
  label: string;
  icon?: ReactNode;
  count?: number;
}

interface TabsProps {
  tabs: Tab[];
  value: string;
  onChange: (value: string) => void;
  variant?: "underline" | "pills";
  className?: string;
}

export function Tabs({ tabs, value, onChange, variant = "underline", className = "" }: TabsProps) {
  if (variant === "pills") {
    return (
      <div className={`flex items-center gap-1.5 p-1 bg-bg-light rounded-lg ${className}`}>
        {tabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => onChange(tab.value)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
              value === tab.value
                ? "bg-surface-light text-primary shadow-sm"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            {tab.icon}
            {tab.label}
            {tab.count !== undefined && (
              <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                value === tab.value ? "bg-primary/10 text-primary" : "bg-border-light/50"
              }`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className={`flex items-center border-b border-border-light ${className}`}>
      {tabs.map((tab) => (
        <button
          key={tab.value}
          onClick={() => onChange(tab.value)}
          className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
            value === tab.value
              ? "border-primary text-primary"
              : "border-transparent text-text-secondary hover:text-text-primary hover:border-border-light"
          }`}
        >
          {tab.icon}
          {tab.label}
          {tab.count !== undefined && (
            <span className={`text-xs px-1.5 py-0.5 rounded-full ${
              value === tab.value ? "bg-primary/10 text-primary" : "bg-border-light/50"
            }`}>
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

interface TabPanelProps {
  value: string;
  activeValue: string;
  children: ReactNode;
}

export function TabPanel({ value, activeValue, children }: TabPanelProps) {
  if (value !== activeValue) return null;
  return <div role="tabpanel">{children}</div>;
}
