"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Edit3,
  Goal as GoalIcon,
  Link2,
  Plus,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { GoalFormDialog } from "@/components/goals/goal-form-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppData } from "@/hooks/use-app-data";
import { useGoals } from "@/hooks/use-goals";
import { formatDateKey, parseLocalDateKey, toLocalDateKey } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Goal, GoalStatus } from "@/types";

const FILTERS = ["all", "active", "completed"] as const;
type GoalFilter = (typeof FILTERS)[number];

function formatValue(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

function statusLabel(status: GoalStatus) {
  return status.replaceAll("_", " ");
}

function statusVariant(status: GoalStatus): "success" | "warning" | "default" | "muted" {
  if (status === "completed") return "success";
  if (status === "in_progress") return "default";
  if (status === "paused") return "warning";
  return "muted";
}

function deadlineText(deadline: string | null) {
  if (!deadline) return "No deadline";
  const today = parseLocalDateKey(toLocalDateKey());
  const target = parseLocalDateKey(deadline);
  const days = Math.ceil((target.getTime() - today.getTime()) / 86_400_000);
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return "Due today";
  return `${days}d remaining`;
}

function modeLabel(mode: Goal["progressMode"]) {
  if (mode === "manual") return "Manual";
  if (mode === "linked_tasks") return "Linked tasks";
  return "Combined";
}

function GoalsLoading() {
  return <AppShell><div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 lg:px-9 xl:px-12"><Skeleton className="h-5 w-28" /><Skeleton className="mt-3 h-11 w-72" /><div className="mt-7 grid gap-3 sm:grid-cols-3">{[0, 1, 2].map((item) => <Skeleton key={item} className="h-24" />)}</div><div className="mt-4 grid gap-4 xl:grid-cols-2"><Skeleton className="h-[420px]" /><Skeleton className="h-[420px]" /></div></div></AppShell>;
}

export function GoalsDashboard() {
  const { status } = useAppData();
  const {
    summaries,
    projects,
    createGoal,
    updateGoal,
    deleteGoal,
  } = useGoals();
  const [filter, setFilter] = useState<GoalFilter>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  if (status === "initializing") return <GoalsLoading />;

  const filtered = summaries.filter(({ goal }) => {
    if (filter === "completed") return goal.status === "completed";
    if (filter === "active") return goal.status === "in_progress" || goal.status === "not_started";
    return true;
  });
  const completed = summaries.filter(({ goal }) => goal.status === "completed").length;
  const active = summaries.filter(({ goal }) => goal.status === "in_progress").length;
  const averageProgress = summaries.length
    ? Math.round(summaries.reduce((sum, item) => sum + item.percentage, 0) / summaries.length)
    : 0;

  function openCreate() {
    setEditingGoal(null);
    setDialogOpen(true);
  }

  function openEdit(goal: Goal) {
    setEditingGoal(goal);
    setDialogOpen(true);
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9 xl:px-12">
        <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div><Badge variant="outline" className="mb-3"><GoalIcon className="size-3" />Goals</Badge><h1 className="text-[2rem] font-bold leading-tight tracking-[-0.045em] sm:text-[2.45rem]">Aim beyond today<span className="text-primary">.</span></h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-[0.9375rem]">Track measurable outcomes manually, from linked task activity, or with both sources together.</p></div>
          <Button size="lg" onClick={openCreate}><Plus />New goal</Button>
        </header>

        <section className="mt-7 grid gap-3 sm:grid-cols-3">
          <Card><CardContent className="flex items-center gap-3 py-4 sm:py-4"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Target className="size-4" /></span><div><p className="text-xl font-bold">{summaries.length}</p><p className="text-[0.6875rem] text-muted-foreground">Total goals · {active} active</p></div></CardContent></Card>
          <Card><CardContent className="flex items-center gap-3 py-4 sm:py-4"><span className="grid size-10 place-items-center rounded-xl bg-success/10 text-success"><CheckCircle2 className="size-4" /></span><div><p className="text-xl font-bold">{completed}</p><p className="text-[0.6875rem] text-muted-foreground">Completed goals</p></div></CardContent></Card>
          <Card><CardContent className="flex items-center gap-3 py-4 sm:py-4"><span className="grid size-10 place-items-center rounded-xl bg-warning/10 text-warning-foreground"><TrendingUp className="size-4" /></span><div><p className="text-xl font-bold">{averageProgress}%</p><p className="text-[0.6875rem] text-muted-foreground">Average progress</p></div></CardContent></Card>
        </section>

        <div className="mt-5 flex items-center justify-between gap-3 border-b border-border pb-4">
          <div className="inline-flex rounded-xl bg-muted p-1">{FILTERS.map((item) => <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)} className={cn("rounded-lg px-4 py-2 text-xs font-semibold capitalize", filter === item ? "bg-card shadow-sm" : "text-muted-foreground")}>{item}</button>)}</div>
          <p className="text-xs text-muted-foreground">{filtered.length} shown</p>
        </div>

        {filtered.length ? (
          <div className="mt-4 grid items-start gap-4 xl:grid-cols-2">
            {filtered.map((summary) => {
              const { goal } = summary;
              const project = projects.find((candidate) => candidate.id === goal.projectId);
              return (
                <Card key={goal.id} className="overflow-hidden">
                  <CardHeader className="border-b border-border bg-[linear-gradient(135deg,rgba(80,80,197,0.045),transparent_55%)]">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><CardTitle className="text-lg">{goal.title}</CardTitle><Badge variant={statusVariant(goal.status)} className="capitalize">{statusLabel(goal.status)}</Badge></div><CardDescription className="mt-2">{goal.description || "No description added."}</CardDescription></div>
                      <div className="flex items-center gap-1"><Button variant="ghost" size="icon" onClick={() => openEdit(goal)} aria-label={`Edit ${goal.title}`}><Edit3 /></Button><AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="hover:bg-destructive/8 hover:text-destructive" aria-label={`Delete ${goal.title}`}><Trash2 /></Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete “{goal.title}”?</AlertDialogTitle><AlertDialogDescription>Live routine tasks will be unlinked. Historical task snapshots remain unchanged. This cannot be undone from the Goals screen.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Keep goal</AlertDialogCancel><AlertDialogAction destructive onClick={() => deleteGoal(goal.id)}>Delete goal</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-5">
                    <div className="flex items-end justify-between gap-4"><div><p className="text-2xl font-bold tracking-[-0.04em]">{formatValue(summary.effectiveValue)} <span className="text-sm font-semibold text-muted-foreground">/ {formatValue(goal.targetValue)} {goal.unit}</span></p><p className="mt-1 text-xs text-muted-foreground">{summary.percentage}% complete</p></div><Badge>{modeLabel(goal.progressMode)}</Badge></div>
                    <Progress value={summary.percentage} className="mt-4" />

                    <div className="mt-5 grid grid-cols-3 gap-2">
                      <div className="rounded-xl bg-muted/45 p-3"><p className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground">Manual</p><p className="mt-1 text-sm font-semibold">{formatValue(summary.manualValue)}</p></div>
                      <div className="rounded-xl bg-muted/45 p-3"><p className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground">Linked</p><p className="mt-1 text-sm font-semibold">{formatValue(summary.linkedValue)}</p></div>
                      <div className="rounded-xl bg-muted/45 p-3"><p className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground">Entries</p><p className="mt-1 text-sm font-semibold">{summary.contributionCount}</p></div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2 text-[0.6875rem] text-muted-foreground"><span className="inline-flex items-center gap-1.5"><CalendarDays className="size-3.5" />{goal.deadline ? <>{formatDateKey(goal.deadline, { month: "short", day: "numeric", year: "numeric" })} · {deadlineText(goal.deadline)}</> : "No deadline"}</span>{project && <span>· {project.name}</span>}</div>

                    {goal.progressMode !== "manual" && !summary.supported && <div className="mt-4 rounded-xl bg-warning/8 p-3 text-xs text-warning-foreground">The unit “{goal.unit}” cannot be derived from linked tasks yet. Use hours, minutes, tasks, sessions, or a matching task quantity unit.</div>}

                    <div className="mt-5 border-t border-border pt-4">
                      <div className="flex items-center justify-between"><div><p className="text-xs font-semibold">Linked activity</p><p className="mt-0.5 text-[0.625rem] text-muted-foreground">{summary.linkedTemplateCount} live templates linked</p></div><Button asChild variant="ghost" size="sm"><Link href="/routines"><Link2 />Link tasks</Link></Button></div>
                      {summary.entries.length ? <div className="mt-3 space-y-2">{summary.entries.slice(0, 3).map((entry) => <div key={entry.instanceId} className="flex items-center justify-between gap-3 rounded-xl bg-muted/35 px-3 py-2.5"><div className="min-w-0"><p className="truncate text-xs font-semibold">{entry.title}</p><p className="mt-0.5 text-[0.625rem] text-muted-foreground">{formatDateKey(entry.date, { month: "short", day: "numeric" })}</p></div><span className="text-xs font-bold text-success">+{formatValue(entry.value)} {entry.unit}</span></div>)}</div> : <p className="mt-3 rounded-xl bg-muted/30 p-3 text-center text-xs text-muted-foreground">No linked contribution has been recorded yet.</p>}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="mt-5 flex min-h-[390px] items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_top,rgba(80,80,197,0.1),transparent_50%)]"><div className="max-w-md p-8 text-center"><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"><Sparkles className="size-6" /></span><h2 className="mt-5 text-xl font-bold">{summaries.length ? "No goals in this filter" : "Set the first long-term target"}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{summaries.length ? "Choose another filter to see your goals." : "Track progress manually or let linked task activity contribute automatically."}</p>{!summaries.length && <Button className="mt-5" onClick={openCreate}><Plus />Create goal</Button>}</div></Card>
        )}
      </div>

      {dialogOpen && <GoalFormDialog open onOpenChange={setDialogOpen} goal={editingGoal} projects={projects} onCreate={createGoal} onUpdate={updateGoal} />}
    </AppShell>
  );
}
