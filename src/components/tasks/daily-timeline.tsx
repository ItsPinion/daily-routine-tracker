"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  History,
  Repeat2,
  Route,
  TimerReset,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { TimelineChart } from "@/components/tasks/timeline-chart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppData } from "@/hooks/use-app-data";
import { useTodayPlan } from "@/hooks/use-today-plan";
import {
  addDaysToDateKey,
  formatDateKey,
  toLocalDateKey,
} from "@/lib/dates";
import {
  buildDailyTimeline,
  minutesToTime,
  type TimelineEntry,
} from "@/lib/timeline";
import { cn } from "@/lib/utils";
import type { TaskStatus } from "@/types";

function formatDuration(minutes: number) {
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded}m`;
  const hours = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

function statusVariant(status: TaskStatus): "success" | "warning" | "default" | "muted" | "outline" {
  if (status === "completed") return "success";
  if (status === "in_progress") return "default";
  if (status === "partially_completed" || status === "paused") return "warning";
  if (["missed", "skipped", "rescheduled"].includes(status)) return "muted";
  return "outline";
}

function statusLabel(status: TaskStatus) {
  return status.replaceAll("_", " ");
}

function comparisonActual(entry: TimelineEntry) {
  if (entry.actualKind === "recorded") {
    return `${minutesToTime(entry.actualStart)}${entry.actualEnd !== null ? `–${minutesToTime(entry.actualEnd)}` : ""} · ${formatDuration(entry.actualDuration)}`;
  }
  return entry.actualLabel;
}

function ComparisonRow({ entry }: { entry: TimelineEntry }) {
  const plannedDuration = entry.instance.snapshot.estimatedDuration ?? 0;
  const deviation = entry.actualDuration > 0 ? Math.round(entry.actualDuration - plannedDuration) : null;

  return (
    <div className="grid gap-3 border-b border-border px-4 py-4 last:border-0 sm:grid-cols-[minmax(0,1.3fr)_minmax(130px,0.75fr)_minmax(150px,0.9fr)_auto] sm:items-center sm:px-5">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-semibold">{entry.instance.snapshot.title}</p>
          {entry.scheduleChanged && <Badge variant="warning">Adjusted</Badge>}
        </div>
        <p className="mt-1 text-[0.6875rem] text-muted-foreground">{entry.instance.snapshot.category}</p>
      </div>
      <div>
        <p className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground sm:hidden">Planned</p>
        <p className="mt-1 font-mono text-xs font-semibold sm:mt-0">{minutesToTime(entry.plannedStart)}–{minutesToTime(entry.plannedEnd)}</p>
        <p className="mt-1 text-[0.625rem] text-muted-foreground">{formatDuration(plannedDuration)}</p>
      </div>
      <div>
        <p className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground sm:hidden">Actual / outcome</p>
        <p className={cn("mt-1 text-xs font-semibold sm:mt-0", entry.actualKind === "none" && "text-muted-foreground")}>{comparisonActual(entry)}</p>
        {deviation !== null && <p className={cn("mt-1 text-[0.625rem]", deviation > 0 ? "text-warning-foreground" : "text-success")}>{deviation > 0 ? "+" : ""}{deviation}m vs plan</p>}
      </div>
      <Badge variant={statusVariant(entry.instance.status)} className="capitalize">{statusLabel(entry.instance.status)}</Badge>
    </div>
  );
}

function TimelineLoading() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 lg:px-9 xl:px-12">
        <Skeleton className="h-5 w-32" /><Skeleton className="mt-3 h-11 w-80" />
        <div className="mt-7 grid gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-24" />)}</div>
        <Skeleton className="mt-4 h-[720px]" />
      </div>
    </AppShell>
  );
}

export function DailyTimeline() {
  const { data, status } = useAppData();
  const [now, setNow] = useState<Date | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  useEffect(() => {
    const updateClock = () => setNow(new Date());
    updateClock();
    const timer = window.setInterval(updateClock, 1_000);
    return () => window.clearInterval(timer);
  }, []);

  const today = now ? toLocalDateKey(now) : null;
  const date = selectedDate ?? today;
  const todayPlan = useTodayPlan(date && date === today ? date : null, now);
  const model = useMemo(
    () => (data && date && now ? buildDailyTimeline(data, date, now) : null),
    [data, date, now],
  );

  if (!data || !now || !date || status === "initializing" || todayPlan.isPreparing) {
    return <TimelineLoading />;
  }

  const isToday = date === today;
  const goToDate = (nextDate: string) => setSelectedDate(nextDate === today ? null : nextDate);

  return (
    <AppShell>
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9 xl:px-12">
        <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Badge variant="outline" className="mb-3"><Route className="size-3" />Daily timeline</Badge>
            <h1 className="text-[2rem] font-bold leading-tight tracking-[-0.045em] sm:text-[2.45rem]">Plan beside reality<span className="text-primary">.</span></h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-[0.9375rem]">See when work was planned, what actually happened, and where the schedule changed.</p>
          </div>

          <div className="flex items-center gap-2 rounded-2xl border border-border bg-card p-2 shadow-card">
            <Button variant="ghost" size="icon" onClick={() => goToDate(addDaysToDateKey(date, -1))} aria-label="Previous day"><ArrowLeft /></Button>
            <Input aria-label="Timeline date" type="date" max={today ?? undefined} value={date} onChange={(event) => goToDate(event.target.value)} className="w-[150px] border-0 bg-transparent font-semibold focus:ring-0" />
            <Button variant="ghost" size="icon" disabled={isToday} onClick={() => goToDate(addDaysToDateKey(date, 1))} aria-label="Next day"><ArrowRight /></Button>
          </div>
        </header>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-bold tracking-[-0.02em]">{formatDateKey(date)}</h2><p className="mt-1 text-xs text-muted-foreground">{isToday ? "Today" : "Historical record"} · {model?.planName ?? "No plan recorded"}</p></div>
          {!isToday && <Button variant="outline" size="sm" onClick={() => setSelectedDate(null)}><CalendarDays /> Return to today</Button>}
        </div>

        {model ? (
          <>
            <section className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Timeline summary">
              <Card><CardContent className="flex items-center gap-3 py-4 sm:py-4"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Clock3 className="size-4" /></span><div><p className="text-xl font-bold tracking-[-0.03em]">{formatDuration(model.plannedMinutes)}</p><p className="text-[0.6875rem] text-muted-foreground">Planned time</p></div></CardContent></Card>
              <Card><CardContent className="flex items-center gap-3 py-4 sm:py-4"><span className="grid size-10 place-items-center rounded-xl bg-success/10 text-success"><TimerReset className="size-4" /></span><div><p className="text-xl font-bold tracking-[-0.03em]">{formatDuration(model.actualMinutes)}</p><p className="text-[0.6875rem] text-muted-foreground">Recorded time</p></div></CardContent></Card>
              <Card><CardContent className="flex items-center gap-3 py-4 sm:py-4"><span className="grid size-10 place-items-center rounded-xl bg-success/10 text-success"><CheckCircle2 className="size-4" /></span><div><p className="text-xl font-bold tracking-[-0.03em]">{model.completedCount}</p><p className="text-[0.6875rem] text-muted-foreground">Completed tasks</p></div></CardContent></Card>
              <Card><CardContent className="flex items-center gap-3 py-4 sm:py-4"><span className="grid size-10 place-items-center rounded-xl bg-warning/10 text-warning-foreground"><CalendarDays className="size-4" /></span><div><p className="text-xl font-bold tracking-[-0.03em]">{model.changedCount}</p><p className="text-[0.6875rem] text-muted-foreground">Schedule changes</p></div></CardContent></Card>
            </section>

            <Card className="mt-4 overflow-hidden">
              <CardHeader className="border-b border-border"><div className="flex flex-wrap items-center justify-between gap-3"><div><CardTitle>Chronological view</CardTitle><CardDescription>Original planned blocks compared with execution and adjustments.</CardDescription></div><Badge variant="outline">{model.entries.length + model.unscheduled.length} tasks</Badge></div></CardHeader>
              <CardContent className="px-3 pt-5 sm:px-5"><TimelineChart model={model} /></CardContent>
            </Card>

            <Card className="mt-4 overflow-hidden">
              <CardHeader className="border-b border-border"><div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-muted text-muted-foreground"><History className="size-4" /></span><div><CardTitle>Task comparison</CardTitle><CardDescription>Precise planned, actual, and outcome details.</CardDescription></div></div></CardHeader>
              <div className="hidden grid-cols-[minmax(0,1.3fr)_minmax(130px,0.75fr)_minmax(150px,0.9fr)_auto] gap-3 border-b border-border bg-muted/30 px-5 py-2.5 text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground sm:grid"><span>Task</span><span>Planned</span><span>Actual / outcome</span><span>Status</span></div>
              <CardContent className="p-0 sm:p-0">{[...model.entries, ...model.unscheduled].map((entry) => <ComparisonRow key={entry.instance.id} entry={entry} />)}</CardContent>
            </Card>
          </>
        ) : (
          <Card className="mt-5 flex min-h-[430px] items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_top,rgba(80,80,197,0.1),transparent_50%)]">
            <div className="max-w-md p-8 text-center"><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"><Route className="size-6" /></span><h2 className="mt-5 text-xl font-bold tracking-[-0.025em]">No timeline for this date</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{isToday && !todayPlan.candidateRoutine ? "No active routine includes today. Choose or adjust a routine first." : "No daily plan was recorded, so there is no historical activity to display."}</p>{isToday && !todayPlan.candidateRoutine ? <Button asChild className="mt-5"><Link href="/routines"><Repeat2 /> Open routine builder</Link></Button> : <Button variant="outline" className="mt-5" onClick={() => setSelectedDate(null)}><CalendarDays /> Return to today</Button>}</div>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
