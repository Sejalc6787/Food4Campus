"use client";

import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";

const COLORS = [
  "var(--color-primary, #3b82f6)",
  "#10b981", "#f59e0b", "#ef4444", "#8b5cf6",
  "#06b6d4", "#ec4899", "#f97316",
];

interface ChartProps {
  data: Array<Record<string, unknown>>;
  height?: number;
  className?: string;
}

// ─── Area/Line Chart ─────────────────────────────────────────────
interface AreaChartProps extends ChartProps {
  xKey: string;
  yKey: string;
  yLabel?: string;
  color?: string;
  gradient?: boolean;
}

export function AreaChartCard({ data, xKey, yKey, yLabel, height = 280, color, gradient = true, className }: AreaChartProps) {
  const stroke = color || COLORS[0];
  return (
    <div className={`min-w-0 w-full ${className || ""}`}>
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
          <defs>
            <linearGradient id={`grad-${yKey}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={stroke} stopOpacity={0.15} />
              <stop offset="95%" stopColor={stroke} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-light, #e5e7eb)" />
          <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: "var(--color-text-secondary, #6b7280)" }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: "var(--color-text-secondary, #6b7280)" }} axisLine={false} tickLine={false} label={yLabel ? { value: yLabel, angle: -90, position: "insideLeft", fontSize: 11 } : undefined} />
          <Tooltip contentStyle={{ borderRadius: "8px", fontSize: 12, border: "1px solid var(--color-border-light, #e5e7eb)" }} />
          <Area type="monotone" dataKey={yKey} stroke={stroke} strokeWidth={2} fill={gradient ? `url(#grad-${yKey})` : "none"} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// ─── Bar Chart ─────────────────────────────────────────────────
interface BarChartProps extends ChartProps {
  xKey: string;
  bars: Array<{ key: string; color?: string; label?: string }>;
  stacked?: boolean;
}

export function BarChartCard({ data, xKey, bars, height = 280, stacked, className }: BarChartProps) {
  return (
    <div className={`min-w-0 w-full ${className || ""}`}>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-light, #e5e7eb)" />
          <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: "var(--color-text-secondary, #6b7280)" }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: "var(--color-text-secondary, #6b7280)" }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={{ borderRadius: "8px", fontSize: 12, border: "1px solid var(--color-border-light, #e5e7eb)" }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {bars.map((bar, i) => (
            <Bar key={bar.key} dataKey={bar.key} name={bar.label || bar.key} fill={bar.color || COLORS[i]} radius={[4, 4, 0, 0]} stackId={stacked ? "stack" : undefined} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ─── Pie Chart ─────────────────────────────────────────────────
interface PieChartProps extends ChartProps {
  nameKey: string;
  valueKey: string;
  innerRadius?: number;
  colors?: string[];
}

export function PieChartCard({ data, nameKey, valueKey, height = 280, innerRadius = 45, colors, className }: PieChartProps) {
  const palette = colors || COLORS;
  return (
    <div className={`min-w-0 w-full ${className || ""}`}>
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="46%"
            innerRadius={innerRadius}
            outerRadius="72%"
            dataKey={valueKey}
            nameKey={nameKey}
            paddingAngle={2}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={palette[i % palette.length]} />
            ))}
          </Pie>
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Tooltip contentStyle={{ borderRadius: "8px", fontSize: 12, border: "1px solid var(--color-border-light, #e5e7eb)" }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

// ─── Peak Hours Heatmap (as bar chart) ─────────────────────────
interface PeakHoursProps {
  data: Array<{ hour: string; orders: number }>;
  height?: number;
  className?: string;
}

export function PeakHoursChart({ data, height = 200, className }: PeakHoursProps) {
  const maxOrders = Math.max(...data.map((d) => d.orders), 1);
  return (
    <div className={`min-w-0 w-full ${className || ""}`}>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
          <XAxis dataKey="hour" tick={{ fontSize: 10, fill: "var(--color-text-secondary, #6b7280)" }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: "var(--color-text-secondary, #6b7280)" }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={{ borderRadius: "8px", fontSize: 12, border: "1px solid var(--color-border-light, #e5e7eb)" }} />
          <Bar dataKey="orders" radius={[3, 3, 0, 0]}>
            {data.map((entry, i) => (
              <Cell key={i} fill={`rgba(59, 130, 246, ${0.2 + (entry.orders / maxOrders) * 0.8})`} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
