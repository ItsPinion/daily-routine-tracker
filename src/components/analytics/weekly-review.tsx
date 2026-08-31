"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CalendarCheck2,
  CheckCircle2,
  Clock3,
  Info,
  Lightbulb,
  ListChecks,
  RotateCcw,
  Sparkles,
  Target,
  TimerReset,
  Trophy,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import {
  CategoryPerformanceChart,
  CompletionTrendChart,
} from "@/components/analytics/analytics-charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppData } from "@/hooks/use-app-data";
import {
  addDaysToDateKey,
  formatDateKey,
  parseLocalDateKey,
  toLocalDateKey,
} from "@/lib/dates";
import {
  calculateWeeklyReview,
  previousWeekAnchor,
  type ReviewObservation,
  type WeeklyReview as WeeklyReviewModel,
} from "@/lib/reviews";
import { cn } from "@/lib/utils";

function formatDuration(minutes: number) {
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded}m`;
  const hours = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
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
        <div className="min-w-0"><p className="truncate text-[0.625rem] font-bold uppercase tracking-[0.12em] text-muted-foreground">{label}</p><p className="mt-1 text-xl font-bold tracking-[-0.035em]">{value}</p><p className="mt-0.5 text-[0.6875rem] leading-4 text-muted-foreground">{detail}</p></div>
      </CardContent>
    </Card>
  );
}

function ObservationCard({ observation }: { observation: ReviewObservation }) {
  const presentation = {
    recorded_fact: { label: "Recorded fact", Icon: ListChecks, className: "bg-muted text-muted-foreground" },
    calculated_metric: { label: "Calculated metric", Icon: BarChart3, className: "bg-primary/10 text-primary" },
    observation: { label: "Observation", Icon: Lightbulb, className: "bg-warning/10 text-warning-foreground" },
  }[observation.kind];
  const Icon = presentation.Icon;
  return (
    <div className="rounded-xl border border-border p-4">
      <div className="flex items-start gap-3">
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", presentation.className)}><Icon className="size-4" /></span>
        <div><Badge variant="outline" className="mb-2">{presentation.label}</Badge><p className="text-sm font-semibold">{observation.title}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{observation.detail}</p></div>
      </div>
    </div>
  );
}

function CategoryHighlight({
  type,
  category,
}: {
  type: "best" | "attention";
  category: WeeklyReviewModel["bestCategory"];
}) {
  const best = type === "best";
  return (
    <Card className={cn("overflow-hidden", best ? "border-success/20" : "border-warning/25")}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <span className={cn("grid size-10 place-items-center rounded-xl", best ? "bg-success/10 text-success" : "bg-warning/10 text-warning-foreground")}>{best ? <Trophy className="size-5" /> : <Target className="size-5" />}</span>
          <Badge variant={best ? "success" : "warning"}>{best ? "Best category" : "Needs attention"}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        {category ? <><h3 className="text-xl font-bold tracking-[-0.025em]">{category.category}</h3><p className="mt-1 text-xs text-muted-foreground">{category.completionRate}% completion · {category.taskCount} tasks · {category.dayCount} days</p><Progress value={category.completionRate} className="mt-4" /></> : <><h3 className="text-sm font-semibold">Insufficient data</h3><p className="mt-1.5 text-xs leading-5 text-muted-foreground">A category must appear on at least two recorded days. Two categories are required to identify one that needs attention.</p></>}
      </CardContent>
    </Card>
  );
}

function DayRow({ day, date }: { day: WeeklyReviewModel["days"][number]; date: string }) {
  return (
    <div className="grid gap-3 border-b border-border px-4 py-3.5 last:border-0 sm:grid-cols-[120px_minmax(0,1fr)_110px_100px] sm:items-center sm:px-5">
      <div><p className="text-xs font-semibold">{new Intl.DateTimeFormat(undefined, { weekday: "long" }).format(parseLocalDateKey(date))}</p><p className="mt-0.5 text-[0.625rem] text-muted-foreground">{shortDate(date)}</p></div>
      {day ? <><div><div className="flex items-center justify-between text-[0.6875rem]"><span className="text-muted-foreground">Completion</span><span className="font-semibold">{day.completionPercentage}%</span></div><Progress value={day.completionPercentage} className="mt-2 h-1.5" /></div><div><p className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">Tracked</p><p className="mt-1 text-xs font-semibold">{formatDuration(day.actualMinutes)}</p></div><div><p className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">Score</p><p className="mt-1 text-xs font-semibold">{day.dailyScore ?? "—"}</p></div></> : <div className="sm:col-span-3"><p className="text-xs text-muted-foreground">No plan recorded</p></div>}
    </div>
  );
}

function ReviewLoading() {
  return <AppShell><div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 lg:px-9 xl:px-12"><Skeleton className="h-5 w-40" /><Skeleton className="mt-3 h-11 w-80" /><Skeleton className="mt-7 h-52" /><div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-24" />)}</div></div></AppShell>;
}

export function WeeklyReview() {
  const { data, status } = useAppData();
  const [now, setNow] = useState<Date | null>(null);
  const [selectedAnchor, setSelectedAnchor] = useState<string | null>(null);

  useEffect(() => {
    const updateClock = () => setNow(new Date());
    updateClock();
    const timer = window.setInterval(updateClock, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const today = now ? toLocalDateKey(now) : null;
  const latestAnchor = today && data
    ? previousWeekAnchor(today, data.settings.weekStartsOn)
    : null;
  const anchor = selectedAnchor ?? latestAnchor;
  const review = useMemo(
    () => data && anchor && now ? calculateWeeklyReview(data, anchor, now) : null,
    [anchor, data, now],
  );

  if (!data || !now || !today || !latestAnchor || !anchor || !review || status === "initializing") {
    return <ReviewLoading />;
  }

  const isLatest = anchor === latestAnchor;
  const trend = review.days.map((day, index) => ({
    label: new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(
      parseLocalDateKey(addDaysToDateKey(review.startDate, index)),
    ),
    completion: day?.completionPercentage ?? null,
    score: day?.dailyScore ?? null,
  }));

  return (
    <AppShell>
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9 xl:px-12">
        <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div><Badge variant="outline" className="mb-3"><CalendarCheck2 className="size-3" />Weekly review</Badge><h1 className="text-[2rem] font-bold leading-tight tracking-[-0.045em] sm:text-[2.45rem]">Close the loop<span className="text-primary">.</span></h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-[0.9375rem]">Review the previous completed week using only what was actually recorded.</p></div>
          <div className="flex items-center gap-2 rounded-2xl border border-border bg-card p-2 shadow-card"><Button variant="ghost" size="icon" onClick={() => setSelectedAnchor(addDaysToDateKey(anchor, -7))} aria-label="Previous week"><ArrowLeft /></Button><div className="min-w-[150px] px-2 text-center"><p className="text-xs font-semibold">{shortDate(review.startDate)} – {shortDate(review.endDate)}</p><p className="mt-0.5 text-[0.625rem] text-muted-foreground">{isLatest ? "Previous week" : "Historical week"}</p></div><Button variant="ghost" size="icon" disabled={isLatest} onClick={() => { const next = addDaysToDateKey(anchor, 7); setSelectedAnchor(next === latestAnchor ? null : next); }} aria-label="Next week"><ArrowRight /></Button></div>
        </header>

        {review.recordedDays === 0 ? (
          <Card className="mt-7 flex min-h-[430px] items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_top,rgba(80,80,197,0.1),transparent_50%)]"><div className="max-w-md p-8 text-center"><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"><CalendarCheck2 className="size-6" /></span><h2 className="mt-5 text-xl font-bold tracking-[-0.025em]">No review data for this week</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">No daily plans were recorded between {formatDateKey(review.startDate)} and {formatDateKey(review.endDate)}.</p>{!isLatest && <Button variant="outline" className="mt-5" onClick={() => setSelectedAnchor(null)}><RotateCcw /> Return to previous week</Button>}</div></Card>
        ) : (
          <>
            <section className="mt-7 overflow-hidden rounded-[1.5rem] bg-[linear-gradient(125deg,#25263a,#393b58)] p-5 text-white shadow-[0_18px_50px_rgba(32,33,51,0.18)] sm:p-7">
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                <div><Badge className="border-white/15 bg-white/10 text-white">{review.recordedDays} recorded days</Badge><h2 className="mt-4 text-3xl font-bold tracking-[-0.045em]">{review.averageCompletion ?? 0}% average completion</h2><p className="mt-2 text-sm text-white/65">{review.completedTasks} of {review.totalTasks} tasks completed · {review.missedTasks} missed · {review.skippedTasks} skipped</p></div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3"><div className="rounded-xl bg-white/[0.075] p-3"><TimerReset className="size-4 text-white/55" /><p className="mt-2 text-lg font-bold">{formatDuration(review.productiveMinutes)}</p><p className="text-[0.5625rem] uppercase tracking-wider text-white/50">Productive</p></div><div className="rounded-xl bg-white/[0.075] p-3"><Sparkles className="size-4 text-white/55" /><p className="mt-2 text-lg font-bold">{formatDuration(review.deepWorkMinutes)}</p><p className="text-[0.5625rem] uppercase tracking-wider text-white/50">Deep work</p></div><div className="col-span-2 rounded-xl bg-white/[0.075] p-3 sm:col-span-1"><Target className="size-4 text-white/55" /><p className="mt-2 text-lg font-bold">{review.planningAccuracy ?? "—"}{review.planningAccuracy !== null && "%"}</p><p className="text-[0.5625rem] uppercase tracking-wider text-white/50">Plan accuracy</p></div></div>
              </div>
            </section>

            <section className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard label="Tasks completed" value={`${review.completedTasks} / ${review.totalTasks}`} detail={`${review.partialTasks} partial`} icon={CheckCircle2} tone="success" />
              <MetricCard label="Productive time" value={formatDuration(review.productiveMinutes)} detail="All recorded task time" icon={Clock3} tone="success" />
              <MetricCard label="Deep work" value={formatDuration(review.deepWorkMinutes)} detail="High-priority duration/quantity work" icon={Sparkles} />
              <MetricCard label="Average score" value={review.averageDailyScore?.toString() ?? "—"} detail={review.averageDailyScore === null ? "No scored days" : "Scored days only"} icon={Target} tone="warning" />
            </section>

            <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(300px,0.75fr)]">
              <Card><CardHeader><CardTitle>Week progression</CardTitle><CardDescription>Completion and available daily scores.</CardDescription></CardHeader><CardContent><CompletionTrendChart data={trend} /></CardContent></Card>
              <div className="grid gap-4"><CategoryHighlight type="best" category={review.bestCategory} /><CategoryHighlight type="attention" category={review.needsAttentionCategory} /></div>
            </div>

            <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(300px,0.75fr)_minmax(0,1.25fr)]">
              <Card><CardHeader><CardTitle>Category performance</CardTitle><CardDescription>Completion across the reviewed week.</CardDescription></CardHeader><CardContent><CategoryPerformanceChart data={review.categories} /></CardContent></Card>
              <Card><CardHeader><div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary"><Info className="size-4" /></span><div><CardTitle>What the data says</CardTitle><CardDescription>Facts and metrics are labeled by evidence type.</CardDescription></div></div></CardHeader><CardContent>{review.observations.length ? <div className="grid gap-3 sm:grid-cols-2">{review.observations.map((observation) => <ObservationCard key={observation.id} observation={observation} />)}</div> : <div className="rounded-xl bg-muted/40 p-5 text-center"><p className="text-sm font-semibold">Not enough data for observations</p><p className="mt-1.5 text-xs leading-5 text-muted-foreground">The recorded metrics remain visible, but no broader conclusion is presented.</p></div>}{review.insufficientDataReasons.length > 0 && <div className="mt-4 rounded-xl border border-border bg-muted/25 p-3"><p className="text-[0.6875rem] font-semibold">Still collecting evidence</p><ul className="mt-2 space-y-1 text-[0.625rem] leading-4 text-muted-foreground">{review.insufficientDataReasons.map((reason) => <li key={reason}>• {reason}</li>)}</ul></div>}</CardContent></Card>
            </div>

            <Card className="mt-4 overflow-hidden"><CardHeader className="border-b border-border"><div className="flex items-center justify-between"><div><CardTitle>Day by day</CardTitle><CardDescription>The seven calendar days in this review period.</CardDescription></div><Badge variant="outline">{review.recordedDays} / 7 recorded</Badge></div></CardHeader><CardContent className="p-0 sm:p-0">{review.days.map((day, index) => <DayRow key={index} day={day} date={addDaysToDateKey(review.startDate, index)} />)}</CardContent></Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
