"use client";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  trend?: { value: number; isPositive: boolean };
  className?: string;
}

export function StatCard({ title, value, subtitle, icon, trend, className = "" }: StatCardProps) {
  return (
    <div className={`bg-surface-light rounded-xl border border-border-light p-3.5 sm:p-5 min-w-0 ${className}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs sm:text-sm text-text-secondary font-medium truncate">{title}</p>
          <p className="text-lg sm:text-2xl font-bold mt-1 truncate">{value}</p>
          {subtitle && <p className="text-xs text-text-secondary mt-1 truncate">{subtitle}</p>}
          {trend && (
            <p className={`text-xs font-semibold mt-1 ${trend.isPositive ? "text-success" : "text-danger"}`}>
              {trend.isPositive ? "↑" : "↓"} {Math.abs(trend.value)}%
            </p>
          )}
        </div>
        {icon && (
          <div className="p-2 sm:p-2.5 rounded-lg bg-primary/10 text-primary shrink-0">{icon}</div>
        )}
      </div>
    </div>
  );
}
