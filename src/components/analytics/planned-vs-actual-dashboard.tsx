"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Info,
  Scale,
  Target,
  TimerReset,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { PlannedActualChart } from "@/components/analytics/analytics-charts";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppData } from "@/hooks/use-app-data";
import {
  calculatePlannedVsActual,
  PLAN_ACTUAL_THRESHOLDS,
  type CategoryAnalytics,
  type PlanningObservation,
  type PlanningObservationType,
} from "@/lib/analytics";
import { addDaysToDateKey, formatDateKey, toLocalDateKey } from "@/lib/dates";
import { cn } from "@/lib/utils";

const RANGES = [7, 30, 90, "all"] as const;
type AnalysisRange = (typeof RANGES)[number];

function formatDuration(minutes: number) {
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded}m`;
  const hours = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

function signedDuration(minutes: number) {
  return `${minutes > 0 ? "+" : minutes < 0 ? "−" : ""}${formatDuration(Math.abs(minutes))}`;
}

function observationPresentation(type: PlanningObservationType) {
  if (type === "underestimated") return { label: "Underestimated", Icon: ArrowUpRight, className: "bg-destructive/8 text-destructive" };
  if (type === "overestimated") return { label: "Overestimated", Icon: ArrowDownRight, className: "bg-warning/10 text-warning-foreground" };
  if (type === "more_completed") return { label: "More than planned", Icon: TrendingUp, className: "bg-success/10 text-success" };
  return { label: "Less than planned", Icon: TrendingDown, className: "bg-muted text-muted-foreground" };
}

function ObservationCard({ observation }: { observation: PlanningObservation }) {
  const presentation = observationPresentation(observation.type);
  const Icon = presentation.Icon;
  return <div className="rounded-2xl border border-border p-4"><div className="flex items-start gap-3"><span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", presentation.className)}><Icon className="size-4" /></span><div><div className="flex items-center gap-2"><Badge variant="outline">{presentation.label}</Badge><span className="text-[0.625rem] text-muted-foreground">n={observation.sampleSize}</span></div><h3 className="mt-2 text-sm font-semibold">{observation.title}</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">{observation.detail}</p><p className="mt-2 border-t border-border pt-2 text-[0.625rem] leading-4 text-muted-foreground"><strong className="text-foreground">Evidence:</strong> {observation.evidence}</p></div></div></div>;
}

function AnalysisLoading() {
  return <AppShell><div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 lg:px-9 xl:px-12"><Skeleton className="h-5 w-40" /><Skeleton className="mt-3 h-11 w-96" /><div className="mt-7 grid gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-24" />)}</div><Skeleton className="mt-4 h-[420px]" /></div></AppShell>;
}

export function PlannedVsActualDashboard() {
  const { data, status } = useAppData();
  const [now, setNow] = useState<Date | null>(null);
  const [range, setRange] = useState<AnalysisRange>(30);

  useEffect(() => {
    const updateClock = () => setNow(new Date());
    updateClock();
    const timer = window.setInterval(updateClock, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const today = now ? toLocalDateKey(now) : null;
  const earliest = data?.dailyPlans.map((plan) => plan.date).sort()[0] ?? today;
  const startDate = today
    ? range === "all"
      ? earliest ?? today
      : addDaysToDateKey(today, -(range - 1))
    : null;
  const analysis = useMemo(
    () => data && startDate && today && now
      ? calculatePlannedVsActual(data, startDate, today, now)
      : null,
    [data, now, startDate, today],
  );

  if (!data || !now || !today || !startDate || !analysis || status === "initializing") {
    return <AnalysisLoading />;
  }

  const chartData: CategoryAnalytics[] = analysis.categories.map((category) => ({
    category: category.category,
    taskCount: category.taskCount,
    dayCount: analysis.recordedDays,
    completedCount: category.completedTasks,
    completionRate: category.deliveryPercentage,
    plannedMinutes: category.plannedMinutes,
    actualMinutes: category.actualMinutes,
  }));

  return (
    <AppShell>
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9 xl:px-12">
        <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"><div><Button asChild variant="ghost" size="sm" className="mb-3 -ml-3"><Link href="/analytics"><ArrowLeft />Back to analytics</Link></Button><h1 className="text-[2rem] font-bold leading-tight tracking-[-0.045em] sm:text-[2.45rem]">Plan versus actual<span className="text-primary">.</span></h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-[0.9375rem]">Separate execution shortfall from estimation error and see where category plans diverge.</p></div><div className="inline-flex w-fit rounded-xl border border-border bg-card p-1 shadow-card">{RANGES.map((item) => <button key={item} type="button" aria-pressed={range === item} onClick={() => setRange(item)} className={cn("rounded-lg px-3 py-2 text-xs font-semibold", range === item ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>{item === "all" ? "All" : `${item}d`}</button>)}</div></header>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4"><div><p className="text-sm font-semibold">{formatDateKey(startDate, { month: "short", day: "numeric", year: "numeric" })} – {formatDateKey(today, { month: "short", day: "numeric", year: "numeric" })}</p><p className="mt-0.5 text-[0.6875rem] text-muted-foreground">{analysis.recordedDays} recorded days · {analysis.totalTasks} planned tasks · {analysis.timedSamples} timed samples</p></div><Badge variant="outline"><CalendarDays className="size-3" />Local history</Badge></div>

        {analysis.recordedDays === 0 ? <Card className="mt-5 flex min-h-[400px] items-center justify-center"><div className="max-w-md p-8 text-center"><Scale className="mx-auto size-9 text-primary" /><h2 className="mt-4 text-xl font-bold">No recorded plans in this range</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Choose a wider period or continue tracking daily plans. No comparison is invented without records.</p></div></Card> : <>
          <section className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Card><CardContent className="flex items-center gap-3 py-4 sm:py-4"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Clock3 className="size-4" /></span><div><p className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground">Planned</p><p className="mt-1 text-xl font-bold">{formatDuration(analysis.plannedMinutes)}</p><p className="text-[0.6875rem] text-muted-foreground">Across {analysis.totalTasks} tasks</p></div></CardContent></Card><Card><CardContent className="flex items-center gap-3 py-4 sm:py-4"><span className="grid size-10 place-items-center rounded-xl bg-success/10 text-success"><TimerReset className="size-4" /></span><div><p className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground">Actual</p><p className="mt-1 text-xl font-bold">{formatDuration(analysis.actualMinutes)}</p><p className="text-[0.6875rem] text-muted-foreground">Recorded execution</p></div></CardContent></Card><Card><CardContent className="flex items-center gap-3 py-4 sm:py-4"><span className={cn("grid size-10 place-items-center rounded-xl", analysis.deviationMinutes > 0 ? "bg-destructive/8 text-destructive" : "bg-warning/10 text-warning-foreground")}><Scale className="size-4" /></span><div><p className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground">Deviation</p><p className="mt-1 text-xl font-bold">{signedDuration(analysis.deviationMinutes)}</p><p className="text-[0.6875rem] text-muted-foreground">Actual minus planned</p></div></CardContent></Card><Card><CardContent className="flex items-center gap-3 py-4 sm:py-4"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Target className="size-4" /></span><div><p className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground">Planning accuracy</p><p className="mt-1 text-xl font-bold">{analysis.planningAccuracy ?? "—"}{analysis.planningAccuracy !== null && "%"}</p><p className="text-[0.6875rem] text-muted-foreground">Aggregate time accuracy</p></div></CardContent></Card></section>

          <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(340px,0.75fr)]"><Card><CardHeader><CardTitle>Category time comparison</CardTitle><CardDescription>Planned and actual hours for the selected range.</CardDescription></CardHeader><CardContent><PlannedActualChart data={chartData} /></CardContent></Card><Card><CardHeader><CardTitle>Evidence thresholds</CardTitle><CardDescription>Claims appear only after these requirements.</CardDescription></CardHeader><CardContent className="space-y-4"><div className="rounded-xl bg-muted/35 p-4"><p className="text-xs font-semibold">Duration estimation</p><p className="mt-1 text-[0.6875rem] leading-5 text-muted-foreground">At least {PLAN_ACTUAL_THRESHOLDS.estimationSamples} timed tasks, a {PLAN_ACTUAL_THRESHOLDS.estimationDifferenceRatio * 100}% ratio difference, and {PLAN_ACTUAL_THRESHOLDS.averageDurationDifferenceMinutes} minutes average deviation.</p></div><div className="rounded-xl bg-muted/35 p-4"><p className="text-xs font-semibold">Completion delivery</p><p className="mt-1 text-[0.6875rem] leading-5 text-muted-foreground">At least {PLAN_ACTUAL_THRESHOLDS.deliverySamples} tasks; ≤{PLAN_ACTUAL_THRESHOLDS.deliveryLowPercentage}% for less or ≥{PLAN_ACTUAL_THRESHOLDS.deliveryHighPercentage}% for more than planned.</p></div><div className="flex gap-2 text-[0.6875rem] leading-5 text-muted-foreground"><Info className="mt-0.5 size-4 shrink-0" />Estimation uses executed timed work. Delivery uses task progress and quantity target ratios, preventing incomplete tasks from being mislabeled as duration overestimates.</div></CardContent></Card></div>

          <Card className="mt-4 overflow-hidden"><CardHeader className="border-b border-border"><div className="flex items-center justify-between gap-3"><div><CardTitle>Category detail</CardTitle><CardDescription>Time deviation and completion delivery shown separately.</CardDescription></div><Badge>{analysis.categories.length} categories</Badge></div></CardHeader><div className="hidden grid-cols-[minmax(110px,1fr)_100px_100px_90px_90px_90px] gap-2 border-b border-border bg-muted/35 px-5 py-2.5 text-[0.5625rem] font-bold uppercase tracking-wider text-muted-foreground md:grid"><span>Category</span><span>Planned</span><span>Actual</span><span>Deviation</span><span>Accuracy</span><span>Delivery</span></div><CardContent className="p-0 sm:p-0">{analysis.categories.map((category) => <div key={category.category} className="grid gap-3 border-b border-border px-4 py-4 last:border-0 md:grid-cols-[minmax(110px,1fr)_100px_100px_90px_90px_90px] md:items-center md:px-5"><div><p className="text-sm font-semibold">{category.category}</p><p className="mt-0.5 text-[0.625rem] text-muted-foreground">{category.completedTasks}/{category.taskCount} tasks · {category.timedSamples} timed</p></div><div><p className="text-[0.5625rem] uppercase text-muted-foreground md:hidden">Planned</p><p className="text-xs font-semibold">{formatDuration(category.plannedMinutes)}</p></div><div><p className="text-[0.5625rem] uppercase text-muted-foreground md:hidden">Actual</p><p className="text-xs font-semibold">{formatDuration(category.actualMinutes)}</p></div><p className={cn("text-xs font-semibold", category.deviationMinutes > 0 ? "text-destructive" : category.deviationMinutes < 0 ? "text-warning-foreground" : "text-muted-foreground")}>{signedDuration(category.deviationMinutes)}</p><p className="text-xs font-semibold">{category.planningAccuracy ?? "—"}{category.planningAccuracy !== null && "%"}</p><div><p className="text-xs font-semibold">{category.deliveryPercentage}%</p><Progress value={Math.min(100, category.deliveryPercentage)} className="mt-1.5 h-1" /></div></div>)}</CardContent></Card>

          <Card className="mt-4"><CardHeader><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><BarChart3 className="size-5" /></span><div><CardTitle>Where the plan differs</CardTitle><CardDescription>Thresholded category observations—not causal explanations.</CardDescription></div></div></CardHeader><CardContent>{analysis.observations.length ? <div className="grid gap-3 md:grid-cols-2">{analysis.observations.map((observation) => <ObservationCard key={observation.id} observation={observation} />)}</div> : <div className="rounded-xl bg-muted/35 p-6 text-center"><CheckCircle2 className="mx-auto size-7 text-muted-foreground" /><p className="mt-3 text-sm font-semibold">No category meets a pattern threshold</p><p className="mt-1 text-xs text-muted-foreground">Detailed metrics remain visible without labeling a category from too little evidence.</p></div>}</CardContent></Card>
        </>}
      </div>
    </AppShell>
  );
}
