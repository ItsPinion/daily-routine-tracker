"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlarmClock,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Circle,
  CircleDot,
  Clock3,
  ListChecks,
  MoreHorizontal,
  PauseCircle,
  Play,
  PlayCircle,
  Repeat2,
  RotateCcw,
  Sparkles,
  TimerReset,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { DailyScoreCard } from "@/components/dashboard/daily-score-card";
import { TaskExecutionDialog } from "@/components/tasks/task-execution-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppData } from "@/hooks/use-app-data";
import { useTodayPlan } from "@/hooks/use-today-plan";
import { formatLongDate, toLocalDateKey } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { DailyTaskInstance } from "@/types";

function greeting(date: Date) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formatClock(date: Date, format: "12h" | "24h") {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: format === "12h",
  }).format(date);
}

function formatDuration(minutes: number) {
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded}m`;
  const hours = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

function ProgressRing({ value }: { value: number }) {
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(Math.max(value, 0), 100) / 100) * circumference;

  return (
    <div className="relative size-32 shrink-0 sm:size-36">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="9" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="white"
          strokeLinecap="round"
          strokeWidth="9"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center text-white">
        <div><span className="text-3xl font-bold tracking-[-0.05em]">{value}</span><span className="text-sm font-semibold text-white/65">%</span><p className="mt-0.5 text-[0.625rem] font-bold uppercase tracking-[0.16em] text-white/55">Progress</p></div>
      </div>
    </div>
  );
}

function statusPresentation(instance: DailyTaskInstance, overdue: boolean) {
  if (instance.status === "completed") return { label: "Completed", Icon: CheckCircle2, color: "text-success", bg: "bg-success/10" };
  if (instance.status === "partially_completed") return { label: `${instance.progress}% done`, Icon: CircleDot, color: "text-warning-foreground", bg: "bg-warning/10" };
  if (instance.status === "in_progress") return { label: "In progress", Icon: PlayCircle, color: "text-primary", bg: "bg-primary/10" };
  if (instance.status === "paused") return { label: "Paused", Icon: PauseCircle, color: "text-warning-foreground", bg: "bg-warning/10" };
  if (instance.status === "missed" || overdue) return { label: "Missed", Icon: XCircle, color: "text-destructive", bg: "bg-destructive/8" };
  if (instance.status === "skipped") return { label: "Skipped", Icon: XCircle, color: "text-muted-foreground", bg: "bg-muted" };
  if (instance.status === "rescheduled") return { label: `Moved to ${instance.rescheduledTo}`, Icon: CalendarDays, color: "text-muted-foreground", bg: "bg-muted" };
  return { label: "Pending", Icon: Circle, color: "text-muted-foreground", bg: "bg-muted/65" };
}

function TaskRow({
  instance,
  overdue,
  isCurrent,
  onComplete,
  onStart,
  onReopen,
  onOpen,
}: {
  instance: DailyTaskInstance;
  overdue: boolean;
  isCurrent: boolean;
  onComplete: () => void;
  onStart: () => void;
  onReopen: () => void;
  onOpen: () => void;
}) {
  const presentation = statusPresentation(instance, overdue);
  const StatusIcon = presentation.Icon;
  const time = instance.scheduledStartOverride ?? instance.snapshot.scheduledStart ?? "Anytime";
  const duration = instance.snapshot.estimatedDuration;

  return (
    <div className={cn("group grid grid-cols-[42px_minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-4 py-3.5 last:border-0 sm:grid-cols-[72px_42px_minmax(0,1fr)_auto] sm:px-5", isCurrent && "bg-primary/[0.035]") }>
      <div className="hidden sm:block">
        <p className="font-mono text-[0.6875rem] font-bold">{time}</p>
        <p className="mt-1 text-[0.625rem] text-muted-foreground">{duration === null ? "Flexible" : formatDuration(duration)}</p>
      </div>

      <button
        type="button"
        onClick={instance.status === "rescheduled" ? onOpen : instance.status === "completed" ? onReopen : onComplete}
        aria-label={instance.status === "rescheduled" ? `View ${instance.snapshot.title}` : instance.status === "completed" ? `Reopen ${instance.snapshot.title}` : `Complete ${instance.snapshot.title}`}
        className={cn("grid size-9 place-items-center rounded-xl outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring", presentation.bg, presentation.color)}
      >
        <StatusIcon className="size-[18px]" />
      </button>

      <button type="button" onClick={onOpen} className="min-w-0 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <div className="flex items-center gap-2">
          <p className={cn("truncate text-sm font-semibold tracking-[-0.01em]", instance.status === "completed" && "text-muted-foreground line-through")}>{instance.snapshot.title}</p>
          {isCurrent && <Badge className="hidden sm:inline-flex">Current</Badge>}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[0.625rem] text-muted-foreground">
          <span className="sm:hidden">{time}</span><span className="sm:hidden">·</span>
          <span>{instance.snapshot.category}</span><span>·</span>
          <span className={presentation.color}>{presentation.label}</span>
          {instance.snapshot.targetValue !== null && <><span>·</span><span>{instance.snapshot.targetValue} {instance.snapshot.targetUnit}</span></>}
        </div>
      </button>

      <div className="flex items-center gap-1">
        {instance.status !== "rescheduled" && instance.status !== "completed" && instance.status !== "in_progress" && (
          <Button variant="ghost" size="icon" className="size-8 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100" onClick={onStart} aria-label={`Start ${instance.snapshot.title}`}>
            <Play />
          </Button>
        )}
        {instance.status !== "rescheduled" && (instance.status === "completed" ? (
          <Button variant="ghost" size="icon" className="size-8 opacity-0 group-hover:opacity-100 focus-visible:opacity-100" onClick={onReopen} aria-label={`Reopen ${instance.snapshot.title}`}><RotateCcw /></Button>
        ) : (
          <Button variant="ghost" size="icon" className="size-8 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100" onClick={onComplete} aria-label={`Mark ${instance.snapshot.title} complete`}><Check /></Button>
        ))}
        <Button variant="ghost" size="icon" className="size-8" onClick={onOpen} aria-label={`Open ${instance.snapshot.title} details`}><MoreHorizontal /></Button>
      </div>
    </div>
  );
}

function DashboardLoading() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 lg:px-9 xl:px-12">
        <Skeleton className="h-5 w-64" /><Skeleton className="mt-3 h-11 w-72" />
        <Skeleton className="mt-7 h-56" />
        <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(310px,0.75fr)]"><Skeleton className="h-[520px]" /><Skeleton className="h-[420px]" /></div>
      </div>
    </AppShell>
  );
}

export function TodayDashboard() {
  const { data, status } = useAppData();
  const [now, setNow] = useState<Date | null>(null);
  const [executionTaskId, setExecutionTaskId] = useState<string | null>(null);

  useEffect(() => {
    const updateClock = () => setNow(new Date());
    updateClock();
    const timer = window.setInterval(updateClock, 1_000);
    return () => window.clearInterval(timer);
  }, []);

  const date = now ? toLocalDateKey(now) : null;
  const {
    metrics,
    candidateRoutine,
    isPreparing,
    completeTask,
    startTask,
    pauseTask,
    reopenTask,
    saveProgress,
    saveNotes,
    skipTask,
    missTask,
    postponeTask,
    rescheduleTask,
  } = useTodayPlan(date, now);

  if (!now || !data || status === "initializing" || isPreparing) return <DashboardLoading />;

  if (!metrics?.plan && !candidateRoutine) {
    return (
      <AppShell>
        <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9 xl:px-12">
          <header><p className="text-sm font-medium text-muted-foreground">{formatLongDate(now)} · {formatClock(now, data.settings.timeFormat)}</p><h1 className="mt-2 text-[2rem] font-bold tracking-[-0.045em] sm:text-[2.45rem]">{greeting(now)}<span className="text-primary">.</span></h1></header>
          <Card className="mt-8 flex min-h-[430px] items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_top,rgba(80,80,197,0.1),transparent_48%)]">
            <div className="max-w-lg p-8 text-center"><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"><CalendarDays className="size-6" /></span>{data.routines.length === 0 ? <><h2 className="mt-5 text-xl font-bold tracking-[-0.025em]">Start with one routine</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Daily OS turns reusable routines into daily plans. Create a routine, add a few tasks, and choose the days it should run. Then come back here to run your day.</p><ol className="mx-auto mt-5 grid max-w-sm gap-2 text-left text-xs text-muted-foreground sm:grid-cols-3"><li className="rounded-xl bg-muted/50 p-3"><span className="font-semibold text-foreground">1. Create</span><p className="mt-1">Choose a template or start fresh.</p></li><li className="rounded-xl bg-muted/50 p-3"><span className="font-semibold text-foreground">2. Schedule</span><p className="mt-1">Add tasks and select active days.</p></li><li className="rounded-xl bg-muted/50 p-3"><span className="font-semibold text-foreground">3. Execute</span><p className="mt-1">Track progress from Today.</p></li></ol><div className="mt-5 flex flex-wrap justify-center gap-2"><Button asChild><Link href="/routines"><Repeat2 /> Create your first routine</Link></Button><Button asChild variant="outline"><Link href="/help">Read the quick guide</Link></Button></div></> : <><h2 className="mt-5 text-xl font-bold tracking-[-0.025em]">No routine is scheduled today</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Activate a routine that includes today, or adjust your default routine’s schedule.</p><div className="mt-5 flex flex-wrap justify-center gap-2"><Button asChild><Link href="/routines"><Repeat2 /> Open routine builder</Link></Button><Button asChild variant="outline"><Link href="/help">View help</Link></Button></div></>}</div>
          </Card>
        </div>
      </AppShell>
    );
  }

  if (!metrics) return <DashboardLoading />;

  const { plan, instances, views, completed, remaining, missed, partial, current, upcoming, progressPercentage, plannedMinutes, actualMinutes } = metrics;
  const actionableTask = current ?? upcoming[0] ?? remaining[0] ?? null;
  const executionInstance = instances.find((instance) => instance.id === executionTaskId) ?? null;
  const scoreBreakdown = data.dailyLogs.find((log) => log.date === date)?.scoreBreakdown ?? null;

  return (
    <AppShell>
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9 xl:px-12">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><span>{formatLongDate(now)}</span><span className="text-border-strong">•</span><span className="font-mono text-xs tabular-nums">{formatClock(now, data.settings.timeFormat)}</span></div>
            <h1 className="mt-2 text-[2rem] font-bold leading-tight tracking-[-0.045em] sm:text-[2.45rem]">{greeting(now)}<span className="text-primary">.</span></h1>
            <p className="mt-2 text-sm text-muted-foreground">Here’s the shape of your day right now.</p>
          </div>
          <Badge variant="success" className="h-8 self-start px-3 sm:self-auto"><span className="size-1.5 rounded-full bg-success" />Saved locally</Badge>
        </header>

        <section className="relative mt-7 overflow-hidden rounded-[1.5rem] bg-[linear-gradient(125deg,#4f4ec2,#6664dc_58%,#7774e3)] p-5 text-white shadow-[0_18px_50px_rgba(73,70,185,0.22)] sm:p-7">
          <div className="pointer-events-none absolute -right-16 -top-24 size-72 bg-white/[0.07] blur-3xl" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2"><Badge className="border-white/15 bg-white/12 text-white">Today’s plan</Badge><span className="text-xs font-medium text-white/65">{plan?.routineName ?? "Custom plan"}</span>{scoreBreakdown && <Badge className="border-white/15 bg-white/12 text-white">Score {scoreBreakdown.total}</Badge>}</div>
              <h2 className="mt-4 text-2xl font-bold tracking-[-0.035em] sm:text-3xl">{completed.length} of {instances.length} tasks complete</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-white/70">{progressPercentage === 100 ? "Everything planned for today is complete." : missed.length ? `${missed.length} task${missed.length === 1 ? " is" : "s are"} past the planned window. You can still recover the day.` : "Keep moving through the plan—one block at a time."}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {actionableTask && actionableTask.status !== "in_progress" && <Button className="bg-white text-[#343447] hover:bg-white/90" onClick={() => startTask(actionableTask.id)}><Play /> {actionableTask.status === "paused" ? "Resume" : `Start ${actionableTask === upcoming[0] ? "next" : "task"}`}</Button>}
                {current?.status === "in_progress" && <Button className="bg-white text-[#343447] hover:bg-white/90" onClick={() => pauseTask(current.id)}><PauseCircle /> Pause current</Button>}
                {current && <Button className="bg-white text-[#343447] hover:bg-white/90" onClick={() => completeTask(current.id)}><Check /> Complete current</Button>}
                {current && <Button variant="ghost" className="text-white hover:bg-white/10 hover:text-white" onClick={() => setExecutionTaskId(current.id)}><MoreHorizontal /> Details</Button>}
                <Button asChild variant="ghost" className="text-white hover:bg-white/10 hover:text-white"><Link href="/routines">View routine <ArrowRight /></Link></Button>
              </div>
            </div>
            <ProgressRing value={progressPercentage} />
          </div>
          <div className="relative mt-6 grid grid-cols-2 gap-2 border-t border-white/12 pt-5 sm:grid-cols-4">
            {[[CheckCircle2, "Completed", String(completed.length)], [ListChecks, "Remaining", String(remaining.length)], [Clock3, "Planned", formatDuration(plannedMinutes)], [TimerReset, "Tracked", formatDuration(actualMinutes)]].map(([Icon, label, value]) => { const ItemIcon = Icon as typeof CheckCircle2; return <div key={String(label)} className="rounded-xl bg-white/[0.075] px-3 py-3"><ItemIcon className="size-4 text-white/60" /><p className="mt-2 text-lg font-bold">{String(value)}</p><p className="text-[0.625rem] font-semibold uppercase tracking-wider text-white/55">{String(label)}</p></div>; })}
          </div>
        </section>

        <div className="mt-4 grid items-start gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(310px,0.75fr)]">
          <Card className="overflow-hidden">
            <CardHeader className="flex-row items-center justify-between border-b border-border pb-4">
              <div><CardTitle>Today</CardTitle><CardDescription>{instances.length} planned blocks · {partial.length} partial · {missed.length} missed</CardDescription></div>
              <Badge variant="outline"><AlarmClock className="size-3" />{plan?.routineName ?? "Custom"}</Badge>
            </CardHeader>
            <CardContent className="p-0 sm:p-0">
              {views.length ? views.map(({ instance, isOverdue }) => (
                <TaskRow key={instance.id} instance={instance} overdue={isOverdue} isCurrent={instance.id === current?.id} onComplete={() => completeTask(instance.id)} onStart={() => startTask(instance.id)} onReopen={() => reopenTask(instance.id)} onOpen={() => setExecutionTaskId(instance.id)} />
              )) : <div className="flex min-h-72 flex-col items-center justify-center p-8 text-center"><Sparkles className="size-6 text-primary" /><p className="mt-3 text-sm font-semibold">A clear day</p><p className="mt-1 text-xs text-muted-foreground">This routine has no tasks scheduled for today.</p></div>}
            </CardContent>
          </Card>

          <div className="grid gap-4">
            <Card className="overflow-hidden">
              <CardHeader className="pb-3"><div className="flex items-center justify-between"><CardTitle>{current ? "Current focus" : actionableTask ? "Next up" : "Day complete"}</CardTitle>{current && <Badge>Now</Badge>}</div></CardHeader>
              <CardContent>
                {actionableTask ? <><div className="rounded-2xl border border-primary/12 bg-primary/[0.045] p-4"><p className="text-[0.625rem] font-bold uppercase tracking-[0.14em] text-primary">{actionableTask.snapshot.category}</p><button type="button" onClick={() => setExecutionTaskId(actionableTask.id)} className="mt-2 text-left text-lg font-bold tracking-[-0.02em] outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">{actionableTask.snapshot.title}</button><div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1"><Clock3 className="size-3.5" />{actionableTask.snapshot.scheduledStart ?? "Anytime"}</span><span className="inline-flex items-center gap-1"><TimerReset className="size-3.5" />{formatDuration(actionableTask.snapshot.estimatedDuration ?? 0)}</span></div>{actionableTask.progress > 0 && <Progress value={actionableTask.progress} className="mt-4" />}</div><div className="mt-3 grid grid-cols-2 gap-2">{actionableTask.status === "in_progress" ? <Button variant="outline" onClick={() => pauseTask(actionableTask.id)}><PauseCircle /> Pause</Button> : <Button onClick={() => startTask(actionableTask.id)}><Play /> {actionableTask.status === "paused" ? "Resume" : "Start"}</Button>}<Button variant="outline" onClick={() => completeTask(actionableTask.id)}><Check /> Complete</Button><Button variant="ghost" className="col-span-2" onClick={() => setExecutionTaskId(actionableTask.id)}><MoreHorizontal /> Details & progress</Button></div></> : <div className="py-7 text-center"><CheckCircle2 className="mx-auto size-9 text-success" /><p className="mt-3 text-sm font-semibold">You’re all caught up</p><p className="mt-1 text-xs text-muted-foreground">There are no remaining tasks in today’s plan.</p></div>}
              </CardContent>
            </Card>

            <DailyScoreCard breakdown={scoreBreakdown} />

            <Card>
              <CardHeader className="pb-3"><CardTitle>Upcoming</CardTitle><CardDescription>The next scheduled blocks.</CardDescription></CardHeader>
              <CardContent className="space-y-1">
                {upcoming.slice(0, 3).length ? upcoming.slice(0, 3).map((instance) => <div key={instance.id} className="flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-muted/50"><span className="grid size-8 place-items-center rounded-lg bg-muted font-mono text-[0.625rem] font-bold text-muted-foreground">{instance.scheduledStartOverride ?? instance.snapshot.scheduledStart}</span><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{instance.snapshot.title}</p><p className="mt-0.5 text-[0.625rem] text-muted-foreground">{instance.snapshot.category}</p></div><button type="button" onClick={() => startTask(instance.id)} aria-label={`Start ${instance.snapshot.title}`} className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary"><Play className="size-3.5" /></button></div>) : <p className="py-4 text-center text-xs text-muted-foreground">No more scheduled tasks.</p>}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {executionInstance && (
        <TaskExecutionDialog
          open
          onOpenChange={(open) => {
            if (!open) setExecutionTaskId(null);
          }}
          instance={executionInstance}
          now={now}
          onStart={() => startTask(executionInstance.id)}
          onPause={() => pauseTask(executionInstance.id)}
          onComplete={() => completeTask(executionInstance.id)}
          onReopen={() => reopenTask(executionInstance.id)}
          onSaveProgress={(input) => saveProgress(executionInstance.id, input)}
          onSaveNotes={(notes) => saveNotes(executionInstance.id, notes)}
          onSkip={(reason) => skipTask(executionInstance.id, reason)}
          onMiss={() => missTask(executionInstance.id)}
          onPostpone={(start, end) => postponeTask(executionInstance.id, start, end)}
          onReschedule={(input) => rescheduleTask(executionInstance.id, input)}
        />
      )}
    </AppShell>
  );
}
