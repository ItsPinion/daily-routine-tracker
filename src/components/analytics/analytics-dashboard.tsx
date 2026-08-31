"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Gauge,
  Scale,
  Sparkles,
  Target,
  TimerReset,
  Trophy,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { DailyScoreCard } from "@/components/dashboard/daily-score-card";
import {
  CategoryDistributionChart,
  CategoryPerformanceChart,
  CompletionTrendChart,
  PlannedActualChart,
} from "@/components/analytics/analytics-charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppData } from "@/hooks/use-app-data";
import { useTodayPlan } from "@/hooks/use-today-plan";
import {
  calculateDailyAnalytics,
  calculateMonthlyAnalytics,
  calculateWeeklyAnalytics,
  type DailyAnalytics,
  type MonthlyAnalytics,
  type WeeklyAnalytics,
} from "@/lib/analytics";
import {
  addDaysToDateKey,
  formatDateKey,
  parseLocalDateKey,
  toLocalDateKey,
} from "@/lib/dates";
import { cn } from "@/lib/utils";

const MODES = ["daily", "weekly", "monthly"] as const;
type AnalyticsMode = (typeof MODES)[number];

function formatDuration(minutes: number) {
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded}m`;
  const hours = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

function addMonthsToDate(date: string, amount: number) {
  const parsed = parseLocalDateKey(date);
  parsed.setDate(1);
  parsed.setMonth(parsed.getMonth() + amount);
  return toLocalDateKey(parsed);
}

function monthLabel(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(
    new Date(year, monthNumber - 1, 1),
  );
}

function shortDate(date: string) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(
    parseLocalDateKey(date),
  );
}

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = "primary",
}: {
  label: string;
  value: string;
  detail: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "primary" | "success" | "warning" | "muted";
}) {
  const tones = {
    primary: "bg-primary/10 text-primary",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning-foreground",
    muted: "bg-muted text-muted-foreground",
  };
  return (
    <Card>
      <CardContent className="flex items-center gap-3 py-4 sm:py-4">
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", tones[tone])}><Icon className="size-4" /></span>
        <div className="min-w-0"><p className="truncate text-[0.625rem] font-bold uppercase tracking-[0.12em] text-muted-foreground">{label}</p><p className="mt-1 text-xl font-bold tracking-[-0.035em]">{value}</p><p className="mt-0.5 truncate text-[0.6875rem] text-muted-foreground">{detail}</p></div>
      </CardContent>
    </Card>
  );
}

function NoData({ period }: { period: string }) {
  return (
    <Card className="flex min-h-[360px] items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_top,rgba(80,80,197,0.1),transparent_50%)]">
      <div className="max-w-md p-8 text-center"><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"><BarChart3 className="size-6" /></span><h2 className="mt-5 text-xl font-bold tracking-[-0.025em]">No recorded plan for {period}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Analytics appear only when daily plans and execution records exist. Nothing is estimated or invented.</p></div>
    </Card>
  );
}

function DailyView({ analytics }: { analytics: DailyAnalytics }) {
  const deviationPositive = analytics.planningDeviation > 0;
  return (
    <>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Completion" value={`${analytics.completionPercentage}%`} detail={`${analytics.completedTasks} of ${analytics.taskCount} completed`} icon={Gauge} />
        <MetricCard label="Outcomes" value={`${analytics.missedTasks} missed`} detail={`${analytics.skippedTasks} skipped · ${analytics.partialTasks} partial`} icon={analytics.missedTasks ? XCircle : CheckCircle2} tone={analytics.missedTasks ? "warning" : "success"} />
        <MetricCard label="Time" value={formatDuration(analytics.actualMinutes)} detail={`${formatDuration(analytics.plannedMinutes)} planned`} icon={TimerReset} tone="success" />
        <MetricCard label="Planning deviation" value={`${deviationPositive ? "+" : analytics.planningDeviation < 0 ? "−" : ""}${formatDuration(Math.abs(analytics.planningDeviation))}`} detail={analytics.planningAccuracy === null ? "No planned duration" : `${analytics.planningAccuracy}% planning accuracy`} icon={deviationPositive ? ArrowUpRight : ArrowDownRight} tone={analytics.planningAccuracy !== null && analytics.planningAccuracy >= 80 ? "success" : "muted"} />
      </section>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card><CardHeader><CardTitle>Planned vs actual by category</CardTitle><CardDescription>Where today’s recorded time diverged from the plan.</CardDescription></CardHeader><CardContent><PlannedActualChart data={analytics.categories} /></CardContent></Card>
        <Card><CardHeader><CardTitle>Category performance</CardTitle><CardDescription>Completion includes saved partial progress.</CardDescription></CardHeader><CardContent><CategoryPerformanceChart data={analytics.categories} /></CardContent></Card>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Card><CardHeader className="pb-3"><CardTitle>Priority completion</CardTitle><CardDescription>High and critical tasks only.</CardDescription></CardHeader><CardContent><div className="flex items-end justify-between"><span className="text-3xl font-bold tracking-[-0.04em]">{analytics.priorityCompletion ?? "—"}{analytics.priorityCompletion !== null && "%"}</span><Target className="size-5 text-primary" /></div>{analytics.priorityCompletion !== null ? <Progress value={analytics.priorityCompletion} className="mt-4" /> : <p className="mt-4 text-xs text-muted-foreground">No priority tasks were planned.</p>}</CardContent></Card>
        <DailyScoreCard breakdown={analytics.scoreBreakdown} />
        <Card><CardHeader className="pb-3"><CardTitle>Task outcomes</CardTitle><CardDescription>Recorded facts for this date.</CardDescription></CardHeader><CardContent className="grid grid-cols-2 gap-3"><div className="rounded-xl bg-success/8 p-3"><p className="text-lg font-bold text-success">{analytics.completedTasks}</p><p className="text-[0.625rem] text-muted-foreground">Completed</p></div><div className="rounded-xl bg-warning/8 p-3"><p className="text-lg font-bold text-warning-foreground">{analytics.partialTasks}</p><p className="text-[0.625rem] text-muted-foreground">Partial</p></div><div className="rounded-xl bg-destructive/6 p-3"><p className="text-lg font-bold text-destructive">{analytics.missedTasks}</p><p className="text-[0.625rem] text-muted-foreground">Missed</p></div><div className="rounded-xl bg-muted p-3"><p className="text-lg font-bold">{analytics.skippedTasks}</p><p className="text-[0.625rem] text-muted-foreground">Skipped</p></div></CardContent></Card>
      </div>
    </>
  );
}

function WeeklyHighlights({ analytics }: { analytics: WeeklyAnalytics }) {
  const items = [
    ["Best day", analytics.bestDay ? `${shortDate(analytics.bestDay.date)} · ${analytics.bestDay.completionPercentage}%` : "Insufficient data"],
    ["Needs attention", analytics.worstDay ? `${shortDate(analytics.worstDay.date)} · ${analytics.worstDay.completionPercentage}%` : "Insufficient data"],
    ["Most consistent category", analytics.mostConsistentCategory ? `${analytics.mostConsistentCategory.category} · ${analytics.mostConsistentCategory.completionRate}%` : "Needs at least 2 recorded days"],
    ["Least consistent category", analytics.leastConsistentCategory ? `${analytics.leastConsistentCategory.category} · ${analytics.leastConsistentCategory.completionRate}%` : "Needs at least 2 recorded days"],
  ];
  return <div className="grid gap-2 sm:grid-cols-2">{items.map(([label, value]) => <div key={label} className="rounded-xl border border-border bg-muted/25 p-3"><p className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground">{label}</p><p className="mt-1.5 text-sm font-semibold">{value}</p></div>)}</div>;
}

function WeeklyView({ analytics }: { analytics: WeeklyAnalytics }) {
  const trend = analytics.days.map((day, index) => ({
    label: new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(
      parseLocalDateKey(addDaysToDateKey(analytics.startDate, index)),
    ),
    completion: day?.completionPercentage ?? null,
    score: day?.dailyScore ?? null,
  }));
  return (
    <>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Average completion" value={analytics.averageCompletion === null ? "—" : `${analytics.averageCompletion}%`} detail={`${analytics.plannedDays} recorded days`} icon={Gauge} />
        <MetricCard label="Productive time" value={formatDuration(analytics.totalProductiveMinutes)} detail="Recorded execution" icon={TimerReset} tone="success" />
        <MetricCard label="Average daily score" value={analytics.averageDailyScore?.toString() ?? "—"} detail={analytics.averageDailyScore === null ? "No scored days" : "Scored days only"} icon={Sparkles} tone="warning" />
        <MetricCard label="Planning accuracy" value={analytics.planningAccuracy === null ? "—" : `${analytics.planningAccuracy}%`} detail="Total planned vs actual" icon={Target} tone="muted" />
      </section>
      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(320px,0.75fr)]">
        <Card><CardHeader><CardTitle>Week progression</CardTitle><CardDescription>Completion and available daily scores across the week.</CardDescription></CardHeader><CardContent><CompletionTrendChart data={trend} /></CardContent></Card>
        <Card><CardHeader><CardTitle>Weekly highlights</CardTitle><CardDescription>Only conclusions supported by recorded observations.</CardDescription></CardHeader><CardContent><WeeklyHighlights analytics={analytics} /></CardContent></Card>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card><CardHeader><CardTitle>Category consistency</CardTitle><CardDescription>Highlights require the category on at least two recorded days.</CardDescription></CardHeader><CardContent><CategoryPerformanceChart data={analytics.categories} /></CardContent></Card>
        <Card><CardHeader><CardTitle>Planned vs actual</CardTitle><CardDescription>Weekly hours grouped by category.</CardDescription></CardHeader><CardContent><PlannedActualChart data={analytics.categories} /></CardContent></Card>
      </div>
    </>
  );
}

function heatColor(completion: number | null) {
  if (completion === null) return "bg-muted/35";
  if (completion >= 90) return "bg-primary";
  if (completion >= 70) return "bg-primary/70";
  if (completion >= 40) return "bg-primary/40";
  if (completion > 0) return "bg-primary/20";
  return "bg-destructive/15";
}

function CalendarHeatmap({ analytics, weekStartsOn }: { analytics: MonthlyAnalytics; weekStartsOn: 0 | 1 }) {
  const firstDate = parseLocalDateKey(`${analytics.month}-01`);
  const offset = (firstDate.getDay() - weekStartsOn + 7) % 7;
  const labels = weekStartsOn === 1 ? ["M", "T", "W", "T", "F", "S", "S"] : ["S", "M", "T", "W", "T", "F", "S"];
  return (
    <div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-[0.5625rem] font-bold text-muted-foreground">{labels.map((label, index) => <span key={`${label}-${index}`}>{label}</span>)}</div>
      <div className="mt-2 grid grid-cols-7 gap-1.5">{Array.from({ length: offset }, (_, index) => <span key={`blank-${index}`} />)}{analytics.days.map(({ date, analytics: day }) => <div key={date} title={`${formatDateKey(date)}: ${day ? `${day.completionPercentage}% completion` : "No plan"}`} className={cn("aspect-square rounded-lg p-1.5 text-[0.625rem] font-semibold", heatColor(day?.completionPercentage ?? null), day && day.completionPercentage >= 70 ? "text-white" : "text-muted-foreground")}><span>{Number(date.slice(-2))}</span></div>)}</div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-[0.5625rem] text-muted-foreground"><span>Less</span>{["bg-muted/35", "bg-primary/20", "bg-primary/40", "bg-primary/70", "bg-primary"].map((color) => <span key={color} className={cn("size-3 rounded", color)} />)}<span>More</span></div>
    </div>
  );
}

function MonthlyView({ analytics, weekStartsOn }: { analytics: MonthlyAnalytics; weekStartsOn: 0 | 1 }) {
  const trend = analytics.days.map(({ date, analytics: day }) => ({
    label: String(Number(date.slice(-2))),
    completion: day?.completionPercentage ?? null,
    score: day?.dailyScore ?? null,
  }));
  return (
    <>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Average completion" value={analytics.averageCompletion === null ? "—" : `${analytics.averageCompletion}%`} detail={`${analytics.plannedDays} recorded days`} icon={Gauge} />
        <MetricCard label="Consistency" value={analytics.consistency === null ? "—" : `${analytics.consistency}%`} detail="Days reaching 80% completion" icon={CalendarDays} tone="success" />
        <MetricCard label="Tracked time" value={formatDuration(analytics.totalTrackedMinutes)} detail={`${formatDuration(analytics.totalPlannedMinutes)} planned`} icon={TimerReset} tone="success" />
        <MetricCard label="Planning accuracy" value={analytics.planningAccuracy === null ? "—" : `${analytics.planningAccuracy}%`} detail="Across all recorded days" icon={Target} tone="muted" />
      </section>
      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.65fr)]">
        <Card><CardHeader><CardTitle>Completion trend</CardTitle><CardDescription>Gaps indicate dates with no generated plan.</CardDescription></CardHeader><CardContent><CompletionTrendChart data={trend} /></CardContent></Card>
        <Card><CardHeader><CardTitle>Consistency calendar</CardTitle><CardDescription>Completion intensity for each recorded day.</CardDescription></CardHeader><CardContent><CalendarHeatmap analytics={analytics} weekStartsOn={weekStartsOn} /></CardContent></Card>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card><CardHeader><CardTitle>Tracked time distribution</CardTitle><CardDescription>Actual recorded minutes by category.</CardDescription></CardHeader><CardContent><CategoryDistributionChart data={analytics.categories} /></CardContent></Card>
        <Card><CardHeader><CardTitle>Category performance</CardTitle><CardDescription>Monthly completion by category.</CardDescription></CardHeader><CardContent><CategoryPerformanceChart data={analytics.categories} /></CardContent></Card>
      </div>
      <Card className="mt-4"><CardHeader><div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary"><Trophy className="size-4" /></span><div><CardTitle>Goal progress</CardTitle><CardDescription>Current locally stored goal values.</CardDescription></div></div></CardHeader><CardContent>{analytics.goals.length ? <div className="grid gap-3 sm:grid-cols-2">{analytics.goals.map(({ goal, percentage }) => <div key={goal.id} className="rounded-xl border border-border p-4"><div className="flex items-center justify-between gap-3"><p className="truncate text-sm font-semibold">{goal.title}</p><Badge>{percentage}%</Badge></div><Progress value={percentage} className="mt-3" /><p className="mt-2 text-[0.6875rem] text-muted-foreground">{goal.currentValue} of {goal.targetValue} {goal.unit}</p></div>)}</div> : <p className="py-5 text-center text-xs text-muted-foreground">No goals have been created yet.</p>}</CardContent></Card>
    </>
  );
}

function AnalyticsLoading() {
  return <AppShell><div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 lg:px-9 xl:px-12"><Skeleton className="h-5 w-32" /><Skeleton className="mt-3 h-11 w-80" /><div className="mt-7 grid gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-24" />)}</div><div className="mt-4 grid gap-4 xl:grid-cols-2"><Skeleton className="h-[380px]" /><Skeleton className="h-[380px]" /></div></div></AppShell>;
}

export function AnalyticsDashboard() {
  const { data, status } = useAppData();
  const [now, setNow] = useState<Date | null>(null);
  const [mode, setMode] = useState<AnalyticsMode>("daily");
  const [anchorDate, setAnchorDate] = useState<string | null>(null);

  useEffect(() => {
    const updateClock = () => setNow(new Date());
    updateClock();
    const timer = window.setInterval(updateClock, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const today = now ? toLocalDateKey(now) : null;
  const anchor = anchorDate ?? today;
  const todayPlan = useTodayPlan(today, now);
  const daily = useMemo(() => data && anchor && now ? calculateDailyAnalytics(data, anchor, now) : null, [anchor, data, now]);
  const weekly = useMemo(() => data && anchor && now ? calculateWeeklyAnalytics(data, anchor, now) : null, [anchor, data, now]);
  const monthly = useMemo(() => data && anchor && now ? calculateMonthlyAnalytics(data, anchor.slice(0, 7), now) : null, [anchor, data, now]);

  if (!data || !now || !today || !anchor || status === "initializing" || todayPlan.isPreparing) return <AnalyticsLoading />;

  const movePeriod = (direction: -1 | 1) => {
    const next = mode === "daily" ? addDaysToDateKey(anchor, direction) : mode === "weekly" ? addDaysToDateKey(anchor, direction * 7) : addMonthsToDate(anchor, direction);
    setAnchorDate(next === today ? null : next);
  };
  const periodLabel = mode === "daily" ? formatDateKey(anchor) : mode === "weekly" && weekly ? `${shortDate(weekly.startDate)} – ${shortDate(weekly.endDate)}` : monthLabel(anchor.slice(0, 7));
  const hasData = mode === "daily" ? daily !== null : mode === "weekly" ? Boolean(weekly?.plannedDays) : Boolean(monthly?.plannedDays);
  const nextDisabled =
    mode === "daily"
      ? anchor >= today
      : mode === "weekly"
        ? addDaysToDateKey(anchor, 7) > today
        : anchor.slice(0, 7) >= today.slice(0, 7);

  return (
    <AppShell>
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9 xl:px-12">
        <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div><Badge variant="outline" className="mb-3"><BarChart3 className="size-3" />Analytics</Badge><h1 className="text-[2rem] font-bold leading-tight tracking-[-0.045em] sm:text-[2.45rem]">Understand the pattern<span className="text-primary">.</span></h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-[0.9375rem]">Measure completion, time, consistency, and planning accuracy from your recorded days.</p></div>
          <div className="flex items-center gap-2 rounded-2xl border border-border bg-card p-2 shadow-card"><Button variant="ghost" size="icon" onClick={() => movePeriod(-1)} aria-label="Previous period"><ArrowLeft /></Button>{mode === "monthly" ? <Input aria-label="Analytics month" type="month" max={today.slice(0, 7)} value={anchor.slice(0, 7)} onChange={(event) => {
              if (event.target.value) setAnchorDate(`${event.target.value}-01`);
            }} className="w-[145px] border-0 bg-transparent font-semibold focus:ring-0" /> : <Input aria-label="Analytics date" type="date" max={today} value={anchor} onChange={(event) => {
              if (event.target.value) {
                setAnchorDate(event.target.value === today ? null : event.target.value);
              }
            }} className="w-[150px] border-0 bg-transparent font-semibold focus:ring-0" />}<Button variant="ghost" size="icon" disabled={nextDisabled} onClick={() => movePeriod(1)} aria-label="Next period"><ArrowRight /></Button></div>
        </header>

        <div className="mt-6 flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2"><div className="inline-flex w-fit rounded-xl bg-muted p-1">{MODES.map((item) => <button key={item} type="button" aria-pressed={mode === item} onClick={() => setMode(item)} className={cn("rounded-lg px-4 py-2 text-xs font-semibold capitalize transition-colors", mode === item ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>{item}</button>)}</div><Button asChild variant="outline" size="sm"><Link href="/analytics/planned-vs-actual"><Scale />Planned vs actual</Link></Button></div>
          <div className="text-left sm:text-right"><p className="text-sm font-semibold">{periodLabel}</p><p className="mt-0.5 text-[0.6875rem] text-muted-foreground">{hasData ? "Calculated from local records" : "No recorded data"}</p></div>
        </div>

        <div className="mt-5">{!hasData ? <NoData period={periodLabel} /> : mode === "daily" && daily ? <DailyView analytics={daily} /> : mode === "weekly" && weekly ? <WeeklyView analytics={weekly} /> : monthly ? <MonthlyView analytics={monthly} weekStartsOn={data.settings.weekStartsOn} /> : null}</div>
      </div>
    </AppShell>
  );
}
