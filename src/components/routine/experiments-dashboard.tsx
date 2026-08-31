"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  History,
  Pencil,
  Plus,
  Scale,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { VersionFormDialog } from "@/components/routine/version-form-dialog";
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
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppData } from "@/hooks/use-app-data";
import { useExperiments } from "@/hooks/use-experiments";
import { compareRoutineVersions } from "@/lib/experiments";
import { formatDateKey } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { RoutineVersion } from "@/types";

function formatDuration(minutes: number) {
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded}m`;
  const hours = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

function deltaLabel(value: number | null) {
  if (value === null) return "—";
  return `${value > 0 ? "+" : ""}${value} pts`;
}

function verdictPresentation(verdict: ReturnType<typeof compareRoutineVersions>["verdict"]) {
  if (verdict === "improved") return { label: "Improved", className: "bg-success/10 text-success", Icon: CheckCircle2 };
  if (verdict === "declined") return { label: "Declined", className: "bg-destructive/8 text-destructive", Icon: ArrowRight };
  if (verdict === "insufficient") return { label: "Insufficient data", className: "bg-muted text-muted-foreground", Icon: History };
  return { label: "Mixed result", className: "bg-warning/10 text-warning-foreground", Icon: Scale };
}

function ComparisonPanel({ comparison }: { comparison: ReturnType<typeof compareRoutineVersions> }) {
  const presentation = verdictPresentation(comparison.verdict);
  const VerdictIcon = presentation.Icon;
  const rows = [
    ["Average completion", comparison.baseline.averageCompletion, comparison.candidate.averageCompletion, comparison.completionDelta],
    ["Consistency", comparison.baseline.consistency, comparison.candidate.consistency, comparison.consistencyDelta],
    ["Planning accuracy", comparison.baseline.planningAccuracy, comparison.candidate.planningAccuracy, comparison.planningAccuracyDelta],
    ["Average score", comparison.baseline.averageDailyScore, comparison.candidate.averageDailyScore, comparison.scoreDelta],
  ] as const;
  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-border"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><CardTitle>Version comparison</CardTitle><CardDescription>Association across attributed daily plans; no causal claim.</CardDescription></div><Badge className={presentation.className}><VerdictIcon className="size-3" />{presentation.label}</Badge></div></CardHeader>
      <CardContent className="pt-5"><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-muted/35 p-4"><p className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground">Baseline</p><p className="mt-1 text-sm font-semibold">v{comparison.baseline.version.versionNumber} · {comparison.baseline.version.name}</p><p className="mt-1 text-[0.6875rem] text-muted-foreground">{comparison.baseline.recordedDays} recorded days</p></div><div className="rounded-xl bg-primary/[0.055] p-4"><p className="text-[0.625rem] font-bold uppercase tracking-wider text-primary">Candidate</p><p className="mt-1 text-sm font-semibold">v{comparison.candidate.version.versionNumber} · {comparison.candidate.version.name}</p><p className="mt-1 text-[0.6875rem] text-muted-foreground">{comparison.candidate.recordedDays} recorded days</p></div></div>
        <div className="mt-5 overflow-hidden rounded-xl border border-border"><div className="grid grid-cols-[minmax(0,1fr)_70px_70px_70px] gap-2 bg-muted/35 px-3 py-2 text-[0.5625rem] font-bold uppercase tracking-wider text-muted-foreground"><span>Metric</span><span>Base</span><span>New</span><span>Delta</span></div>{rows.map(([label, base, candidate, difference]) => <div key={label} className="grid grid-cols-[minmax(0,1fr)_70px_70px_70px] gap-2 border-t border-border px-3 py-3 text-xs"><span className="font-semibold">{label}</span><span>{base === null ? "—" : `${base}%`}</span><span>{candidate === null ? "—" : `${candidate}%`}</span><span className={cn("font-semibold", difference !== null && difference > 0 ? "text-success" : difference !== null && difference < 0 ? "text-destructive" : "text-muted-foreground")}>{deltaLabel(difference)}</span></div>)}</div>
        <div className={cn("mt-5 rounded-xl p-4", presentation.className)}><p className="text-sm font-semibold">{comparison.explanation}</p><p className="mt-1.5 text-xs leading-5 opacity-80">A verdict requires at least 3 recorded days for each version. Completion must move by at least 5 points without consistency moving in the opposite direction.</p></div>
      </CardContent>
    </Card>
  );
}

function ExperimentsLoading() {
  return <AppShell><div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 lg:px-9 xl:px-12"><Skeleton className="h-5 w-40" /><Skeleton className="mt-3 h-11 w-80" /><div className="mt-7 grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]"><Skeleton className="h-[420px]" /><Skeleton className="h-[620px]" /></div></div></AppShell>;
}

export function ExperimentsDashboard() {
  const { data, status } = useAppData();
  const {
    routines,
    versions,
    performances,
    createVersion,
    updateVersion,
    deleteVersion,
  } = useExperiments();
  const [selectedRoutineId, setSelectedRoutineId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingVersion, setEditingVersion] = useState<RoutineVersion | null>(null);
  const [baselineId, setBaselineId] = useState<string | null>(null);
  const [candidateId, setCandidateId] = useState<string | null>(null);

  if (!data || status === "initializing") return <ExperimentsLoading />;

  const selectedRoutine = routines.find((routine) => routine.id === selectedRoutineId) ?? routines.find((routine) => routine.id === data.settings.defaultRoutineId) ?? routines[0] ?? null;
  const selectedVersions = versions.filter((version) => version.routineId === selectedRoutine?.id).sort((a, b) => a.activeFrom.localeCompare(b.activeFrom));
  const selectedPerformances = selectedVersions.map((version) => performances.find((item) => item.version.id === version.id)!).filter(Boolean);
  const effectiveBaseline = selectedPerformances.find((item) => item.version.id === baselineId) ?? selectedPerformances.at(-2) ?? null;
  const effectiveCandidate = selectedPerformances.find((item) => item.version.id === candidateId) ?? selectedPerformances.at(-1) ?? null;
  const comparison = effectiveBaseline && effectiveCandidate && effectiveBaseline.version.id !== effectiveCandidate.version.id ? compareRoutineVersions(effectiveBaseline, effectiveCandidate) : null;
  const currentTasks = data.routineTasks.filter((task) => task.routineId === selectedRoutine?.id);
  const latestVersion = selectedVersions.at(-1) ?? null;

  function openCreate() {
    setEditingVersion(null);
    setDialogOpen(true);
  }

  function openEdit(version: RoutineVersion) {
    setEditingVersion(version);
    setDialogOpen(true);
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9 xl:px-12">
        <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"><div><Badge variant="outline" className="mb-3"><FlaskConical className="size-3" />Routine experiments</Badge><h1 className="text-[2rem] font-bold leading-tight tracking-[-0.045em] sm:text-[2.45rem]">Test the routine, not yourself<span className="text-primary">.</span></h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-[0.9375rem]">Capture routine configurations, attribute daily plans by date, and compare whether consistency changed.</p></div>{selectedRoutine && <Button size="lg" onClick={openCreate}><Plus />Capture next version</Button>}</header>

        {routines.length === 0 ? <Card className="mt-7 flex min-h-[420px] items-center justify-center"><div className="max-w-sm p-8 text-center"><FlaskConical className="mx-auto size-8 text-primary" /><h2 className="mt-4 text-lg font-bold">Create a routine first</h2><Button asChild className="mt-5"><Link href="/routines">Open routine builder</Link></Button></div></Card> : <>
          <div className="mt-6 flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between"><div className="w-full max-w-sm"><label htmlFor="experiment-routine" className="text-xs font-semibold">Routine</label><Select id="experiment-routine" value={selectedRoutine?.id ?? ""} onChange={(event) => { setSelectedRoutineId(event.target.value); setBaselineId(null); setCandidateId(null); }} className="mt-1.5"><option value="" disabled>Select routine</option>{routines.map((routine) => <option key={routine.id} value={routine.id}>{routine.name}</option>)}</Select></div><div className="text-sm text-muted-foreground">{selectedVersions.length} captured version{selectedVersions.length === 1 ? "" : "s"} · {currentTasks.length} current tasks</div></div>

          {selectedVersions.length === 0 ? <Card className="mt-5 flex min-h-[390px] items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_top,rgba(80,80,197,0.1),transparent_50%)]"><div className="max-w-md p-8 text-center"><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"><FlaskConical className="size-6" /></span><h2 className="mt-5 text-xl font-bold">Capture the baseline</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Save the current routine as version 1. Future daily plans will be attributed by the effective date you choose.</p><Button className="mt-5" onClick={openCreate}><Plus />Capture first version</Button></div></Card> : <div className="mt-5 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(380px,0.9fr)]">
            <div className="space-y-4"><Card><CardHeader><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><History className="size-5" /></span><div><CardTitle>Version timeline</CardTitle><CardDescription>Frozen routine snapshots and their effective ranges.</CardDescription></div></div></CardHeader><CardContent className="space-y-3">{selectedPerformances.map((performance, index) => { const version = performance.version; const isLatest = latestVersion?.id === version.id; return <div key={version.id} className="relative rounded-2xl border border-border p-4"><div className="flex items-start justify-between gap-4"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Badge>v{version.versionNumber}</Badge><h3 className="font-semibold">{version.name}</h3>{isLatest && <Badge variant="success">Current range</Badge>}</div><p className="mt-2 text-xs text-muted-foreground">{formatDateKey(version.activeFrom, { month: "short", day: "numeric", year: "numeric" })} – {version.activeTo ? formatDateKey(version.activeTo, { month: "short", day: "numeric", year: "numeric" }) : "Present"}</p>{version.notes && <p className="mt-2 text-xs leading-5 text-muted-foreground">{version.notes}</p>}</div><div className="flex gap-1"><Button variant="ghost" size="icon" onClick={() => openEdit(version)} aria-label={`Edit ${version.name}`}><Pencil /></Button>{isLatest && <AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="hover:bg-destructive/8 hover:text-destructive" aria-label={`Delete ${version.name}`}><Trash2 /></Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete latest version?</AlertDialogTitle><AlertDialogDescription>The previous version will reopen through the present. Daily plans will be reattributed by date; task snapshots remain unchanged.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Keep version</AlertDialogCancel><AlertDialogAction destructive onClick={() => deleteVersion(version.id)}>Delete version</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>}</div></div><div className="mt-4 grid grid-cols-3 gap-2"><div className="rounded-xl bg-muted/40 p-3"><p className="text-[0.5625rem] uppercase tracking-wider text-muted-foreground">Tasks</p><p className="mt-1 text-sm font-bold">{version.taskSnapshots.length}</p></div><div className="rounded-xl bg-muted/40 p-3"><p className="text-[0.5625rem] uppercase tracking-wider text-muted-foreground">Plan/day</p><p className="mt-1 text-sm font-bold">{formatDuration(performance.plannedMinutesPerDay)}</p></div><div className="rounded-xl bg-muted/40 p-3"><p className="text-[0.5625rem] uppercase tracking-wider text-muted-foreground">Recorded</p><p className="mt-1 text-sm font-bold">{performance.recordedDays} days</p></div></div>{performance.recordedDays > 0 && <div className="mt-4"><div className="flex justify-between text-[0.6875rem]"><span>Average completion</span><span className="font-semibold">{performance.averageCompletion}%</span></div><Progress value={performance.averageCompletion ?? 0} className="mt-2" /></div>}{index < selectedPerformances.length - 1 && <div className="absolute -bottom-4 left-8 h-4 border-l border-dashed border-primary/35" />}</div>; })}</CardContent></Card></div>

            <div className="space-y-4"><Card><CardHeader><CardTitle>Choose versions</CardTitle><CardDescription>Compare any two captured configurations.</CardDescription></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2"><div><label htmlFor="baseline-version" className="text-xs font-semibold">Baseline</label><Select id="baseline-version" value={effectiveBaseline?.version.id ?? ""} onChange={(event) => setBaselineId(event.target.value)} className="mt-1.5"><option value="" disabled>Select</option>{selectedPerformances.map((item) => <option key={item.version.id} value={item.version.id}>v{item.version.versionNumber} · {item.version.name}</option>)}</Select></div><div><label htmlFor="candidate-version" className="text-xs font-semibold">Candidate</label><Select id="candidate-version" value={effectiveCandidate?.version.id ?? ""} onChange={(event) => setCandidateId(event.target.value)} className="mt-1.5"><option value="" disabled>Select</option>{selectedPerformances.map((item) => <option key={item.version.id} value={item.version.id}>v{item.version.versionNumber} · {item.version.name}</option>)}</Select></div></CardContent></Card>{comparison ? <ComparisonPanel comparison={comparison} /> : <Card><CardContent className="py-10 text-center"><Scale className="mx-auto size-8 text-muted-foreground" /><p className="mt-3 text-sm font-semibold">Capture at least two versions</p><p className="mt-1 text-xs text-muted-foreground">Each version needs three recorded days for a verdict.</p></CardContent></Card>}<Card><CardContent className="flex gap-3 py-4"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-warning/10 text-warning-foreground"><Sparkles className="size-4" /></span><div><p className="text-sm font-semibold">Interpret carefully</p><p className="mt-1 text-xs leading-5 text-muted-foreground">The comparison reports association, not causation. Changes in workload, deadlines, or context may also affect performance.</p></div></CardContent></Card></div>
          </div>}
        </>}
      </div>

      {dialogOpen && selectedRoutine && <VersionFormDialog open onOpenChange={setDialogOpen} routine={selectedRoutine} routineTaskCount={currentTasks.length} versions={selectedVersions} version={editingVersion} onCreate={createVersion} onUpdate={updateVersion} />}
    </AppShell>
  );
}
