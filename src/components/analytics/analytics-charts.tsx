"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CategoryAnalytics } from "@/lib/analytics";

const COLORS = Array.from({ length: 7 }, (_, index) => `var(--chart-${index + 1})`);
const axisStyle = { fontSize: 10, fill: "var(--muted-foreground)" };

function ChartTooltip({
  active,
  payload,
  label,
  suffix = "",
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
  suffix?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-card/95 p-3 text-xs shadow-xl backdrop-blur">
      <p className="mb-2 font-semibold">{label}</p>
      {payload.map((item) => (
        <div key={item.name} className="mt-1 flex items-center justify-between gap-5 text-muted-foreground">
          <span className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ backgroundColor: item.color }} />{item.name}</span>
          <span className="font-semibold text-foreground">{item.value}{suffix}</span>
        </div>
      ))}
    </div>
  );
}

export function CompletionTrendChart({
  data,
}: {
  data: Array<{ label: string; completion: number | null; score?: number | null }>;
}) {
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 12, right: 12, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="label" tick={axisStyle} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} tick={axisStyle} axisLine={false} tickLine={false} />
          <Tooltip content={<ChartTooltip suffix="%" />} />
          <Line type="monotone" dataKey="completion" name="Completion" stroke="var(--chart-1)" strokeWidth={2.5} dot={{ r: 3, fill: "var(--chart-1)" }} activeDot={{ r: 5 }} isAnimationActive={false} connectNulls />
          {data.some((item) => item.score !== null && item.score !== undefined) && (
            <Line type="monotone" dataKey="score" name="Daily score" stroke="var(--chart-2)" strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false} connectNulls />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryPerformanceChart({ data }: { data: CategoryAnalytics[] }) {
  const chartData = data.slice(0, 7).map((category) => ({
    category: category.category,
    completion: category.completionRate,
  }));
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 16, left: 10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
          <XAxis type="number" domain={[0, 100]} tick={axisStyle} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="category" width={72} tick={axisStyle} axisLine={false} tickLine={false} />
          <Tooltip content={<ChartTooltip suffix="%" />} />
          <Bar dataKey="completion" name="Completion" fill="var(--chart-1)" radius={[0, 6, 6, 0]} barSize={16} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PlannedActualChart({ data }: { data: CategoryAnalytics[] }) {
  const chartData = data.slice(0, 7).map((category) => ({
    category: category.category,
    Planned: Math.round((category.plannedMinutes / 60) * 10) / 10,
    Actual: Math.round((category.actualMinutes / 60) * 10) / 10,
  }));
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="category" tick={axisStyle} axisLine={false} tickLine={false} />
          <YAxis tick={axisStyle} axisLine={false} tickLine={false} unit="h" />
          <Tooltip content={<ChartTooltip suffix="h" />} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar dataKey="Planned" fill="var(--secondary)" radius={[5, 5, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="Actual" fill="var(--chart-1)" radius={[5, 5, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryDistributionChart({ data }: { data: CategoryAnalytics[] }) {
  const chartData = data
    .filter((category) => category.actualMinutes > 0)
    .map((category) => ({ name: category.category, value: Math.round(category.actualMinutes) }));

  if (!chartData.length) {
    return <div className="grid h-[260px] place-items-center text-center text-xs text-muted-foreground">Record task duration to see tracked-time distribution.</div>;
  }

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={2} isAnimationActive={false}>
            {chartData.map((entry, index) => <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />)}
          </Pie>
          <Tooltip content={<ChartTooltip suffix="m" />} />
          <Legend wrapperStyle={{ fontSize: 10 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
