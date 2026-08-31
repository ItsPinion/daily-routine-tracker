"use client";

import { useId, useMemo, useState } from "react";
import {
  CalendarClock,
  Check,
  Clock3,
  History,
  Pause,
  Play,
  RotateCcw,
  Save,
  SkipForward,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldHint } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { toLocalDateKey } from "@/lib/dates";
import {
  getEffectiveActualDuration,
  getEffectiveScheduledEnd,
  getEffectiveScheduledStart,
  type RescheduleTaskInput,
  type SaveTaskProgressInput,
} from "@/lib/daily";
import { cn } from "@/lib/utils";
import type { DailyTaskInstance } from "@/types";

type DialogMode = "main" | "skip" | "postpone" | "reschedule";

function formatDuration(minutes: number) {
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded}m`;
  const hours = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

function statusLabel(status: DailyTaskInstance["status"]) {
  return status.replaceAll("_", " ");
}

interface TaskExecutionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  instance: DailyTaskInstance;
  now: Date;
  onStart: () => void;
  onPause: () => void;
  onComplete: () => void;
  onReopen: () => void;
  onSaveProgress: (input: SaveTaskProgressInput) => void;
  onSaveNotes: (notes: string) => void;
  onSkip: (reason: string) => void;
  onMiss: () => void;
  onPostpone: (start: string, end: string | null) => void;
  onReschedule: (input: RescheduleTaskInput) => void;
}

export function TaskExecutionDialog({
  open,
  onOpenChange,
  instance,
  now,
  onStart,
  onPause,
  onComplete,
  onReopen,
  onSaveProgress,
  onSaveNotes,
  onSkip,
  onMiss,
  onPostpone,
  onReschedule,
}: TaskExecutionDialogProps) {
  const formId = useId();
  const [mode, setMode] = useState<DialogMode>("main");
  const [progress, setProgress] = useState(String(instance.progress));
  const [actualValue, setActualValue] = useState(
    instance.actualValue === null ? "" : String(instance.actualValue),
  );
  const [actualDuration, setActualDuration] = useState(String(Math.round(instance.actualDuration)));
  const [notes, setNotes] = useState(instance.notes);
  const [skipReason, setSkipReason] = useState(instance.skipReason ?? "");
  const [postponeStart, setPostponeStart] = useState(
    getEffectiveScheduledStart(instance) ?? "",
  );
  const [postponeEnd, setPostponeEnd] = useState(
    getEffectiveScheduledEnd(instance) ?? "",
  );
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleStart, setRescheduleStart] = useState(
    getEffectiveScheduledStart(instance) ?? "",
  );
  const [rescheduleEnd, setRescheduleEnd] = useState(
    getEffectiveScheduledEnd(instance) ?? "",
  );
  const [error, setError] = useState<string | null>(null);

  const plannedMinutes = instance.snapshot.estimatedDuration ?? 0;
  const liveActualMinutes = getEffectiveActualDuration(instance, now);
  const targetValue = instance.snapshot.targetValue;
  const isQuantity = instance.snapshot.type === "quantity" && targetValue !== null;
  const recentHistory = useMemo(
    () => [...instance.statusHistory].reverse().slice(0, 5),
    [instance.statusHistory],
  );

  function runAction(action: () => void, close = true) {
    setError(null);
    try {
      action();
      if (close) onOpenChange(false);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "The task could not be updated.");
    }
  }

  function updateQuantity(value: string) {
    setActualValue(value);
    const completed = Number(value);
    if (targetValue && Number.isFinite(completed)) {
      setProgress(String(Math.min(100, Math.max(0, Math.round((completed / targetValue) * 100)))));
    }
  }

  function saveProgress() {
    const progressValue = Number(progress);
    const durationValue = Number(actualDuration || 0);
    const quantityValue = actualValue.trim() ? Number(actualValue) : null;
    runAction(() =>
      onSaveProgress({
        progress: progressValue,
        actualValue: isQuantity ? quantityValue : null,
        actualDuration: durationValue,
        notes,
      }),
    );
  }

  function submitReschedule() {
    if (!rescheduleDate) {
      setError("Choose a destination date.");
      return;
    }
    runAction(() =>
      onReschedule({
        date: rescheduleDate,
        scheduledStart: rescheduleStart || null,
        scheduledEnd: rescheduleEnd || null,
      }),
    );
  }

  function mainContent() {
    return (
      <>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-muted/35 p-3">
            <p className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground">Planned</p>
            <p className="mt-1.5 text-sm font-bold">{formatDuration(plannedMinutes)}</p>
          </div>
          <div className="rounded-xl border border-border bg-muted/35 p-3">
            <p className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground">Actual</p>
            <p className="mt-1.5 text-sm font-bold">{formatDuration(liveActualMinutes)}</p>
          </div>
          <div className="rounded-xl border border-border bg-muted/35 p-3">
            <p className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground">Progress</p>
            <p className="mt-1.5 text-sm font-bold">{Math.round(instance.progress)}%</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {instance.status === "rescheduled" ? (
            <Button variant="outline" disabled><CalendarClock /> Moved</Button>
          ) : instance.status === "in_progress" ? (
            <Button variant="outline" onClick={() => runAction(onPause)}><Pause /> Pause</Button>
          ) : instance.status === "paused" ? (
            <Button onClick={() => runAction(onStart)}><Play /> Resume</Button>
          ) : instance.status === "completed" ? (
            <Button variant="outline" onClick={() => runAction(onReopen)}><RotateCcw /> Reopen</Button>
          ) : (
            <Button onClick={() => runAction(onStart)}><Play /> Start</Button>
          )}
          {instance.status !== "completed" && instance.status !== "rescheduled" && (
            <Button variant="outline" onClick={() => runAction(onComplete)}><Check /> Complete</Button>
          )}
          <Button variant="ghost" onClick={() => setMode("postpone")} disabled={instance.status === "completed" || instance.status === "rescheduled"}><Clock3 /> Postpone</Button>
          <Button variant="ghost" onClick={() => setMode("reschedule")} disabled={instance.status === "rescheduled"}><CalendarClock /> Reschedule</Button>
        </div>

        <section className="mt-6 rounded-2xl border border-border p-4">
          <div className="flex items-center justify-between gap-3">
            <div><h3 className="text-sm font-semibold">Record progress</h3><p className="mt-0.5 text-[0.6875rem] text-muted-foreground">Partial work counts. Save what actually happened.</p></div>
            <Badge variant={Number(progress) >= 100 ? "success" : Number(progress) > 0 ? "warning" : "muted"}>{Number(progress) || 0}%</Badge>
          </div>

          <div className="mt-4">
            <input
              aria-label="Task progress percentage"
              type="range"
              min="0"
              max="100"
              step="5"
              value={progress}
              onChange={(event) => setProgress(event.target.value)}
              className="h-2 w-full cursor-pointer accent-primary"
            />
            <Progress value={Number(progress) || 0} className="mt-2" />
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {isQuantity && (
              <Field>
                <Label htmlFor={`${formId}-quantity`}>Completed quantity</Label>
                <Input id={`${formId}-quantity`} type="number" min="0" step="any" value={actualValue} onChange={(event) => updateQuantity(event.target.value)} />
                <FieldHint>Target: {targetValue} {instance.snapshot.targetUnit}</FieldHint>
              </Field>
            )}
            <Field className={cn(!isQuantity && "sm:col-span-2")}>
              <Label htmlFor={`${formId}-duration`}>Actual duration (minutes)</Label>
              <Input id={`${formId}-duration`} type="number" min="0" step="1" value={actualDuration} onChange={(event) => setActualDuration(event.target.value)} />
              <FieldHint>Active time is settled automatically when paused or completed.</FieldHint>
            </Field>
          </div>

          <Field className="mt-4">
            <Label htmlFor={`${formId}-notes`}>Notes</Label>
            <Textarea id={`${formId}-notes`} value={notes} maxLength={6000} rows={3} onChange={(event) => setNotes(event.target.value)} placeholder="What happened? Add useful context for your review." />
          </Field>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => runAction(() => onSaveNotes(notes))}><Save /> Save notes</Button>
            <Button onClick={saveProgress} disabled={instance.status === "rescheduled"}><Check /> Save progress</Button>
          </div>
        </section>

        <section className="mt-5 grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => setMode("skip")} disabled={instance.status === "completed" || instance.status === "rescheduled"}><SkipForward /> Skip</Button>
          <Button variant="outline" onClick={() => runAction(onMiss)} disabled={instance.status === "completed" || instance.status === "rescheduled"}><XCircle /> Mark missed</Button>
        </section>

        <section className="mt-6 border-t border-border pt-5">
          <div className="flex items-center gap-2"><History className="size-4 text-muted-foreground" /><h3 className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">Recent activity</h3></div>
          <div className="mt-3 space-y-3">
            {recentHistory.map((change) => (
              <div key={change.id} className="flex gap-3 text-xs">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary/60" />
                <div><p className="font-semibold capitalize">{statusLabel(change.toStatus)}</p><p className="mt-0.5 leading-5 text-muted-foreground">{change.reason ?? "Status updated"} · {new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(change.changedAt))}</p></div>
              </div>
            ))}
          </div>
        </section>
      </>
    );
  }

  function secondaryContent() {
    if (mode === "skip") {
      return <><Field><Label htmlFor={`${formId}-skip-reason`}>Why are you skipping this task?</Label><Textarea id={`${formId}-skip-reason`} value={skipReason} autoFocus onChange={(event) => setSkipReason(event.target.value)} placeholder="Schedule conflict, no longer needed, low energy…" /><FieldHint>This context will be available in later reviews.</FieldHint></Field><DialogFooter><Button variant="outline" onClick={() => setMode("main")}>Back</Button><Button onClick={() => runAction(() => onSkip(skipReason))}><SkipForward /> Skip task</Button></DialogFooter></>;
    }
    if (mode === "postpone") {
      return <><div className="grid grid-cols-2 gap-4"><Field><Label htmlFor={`${formId}-postpone-start`}>New start</Label><Input id={`${formId}-postpone-start`} type="time" value={postponeStart} autoFocus onChange={(event) => setPostponeStart(event.target.value)} /></Field><Field><Label htmlFor={`${formId}-postpone-end`}>New end</Label><Input id={`${formId}-postpone-end`} type="time" value={postponeEnd} onChange={(event) => setPostponeEnd(event.target.value)} /></Field></div><FieldHint className="mt-3">The original planned time remains in history; this becomes today’s operational time.</FieldHint><DialogFooter><Button variant="outline" onClick={() => setMode("main")}>Back</Button><Button onClick={() => runAction(() => onPostpone(postponeStart, postponeEnd || null))}><Clock3 /> Postpone task</Button></DialogFooter></>;
    }
    return <><div className="grid gap-4 sm:grid-cols-3"><Field><Label htmlFor={`${formId}-reschedule-date`}>New date</Label><Input id={`${formId}-reschedule-date`} type="date" min={toLocalDateKey(now)} value={rescheduleDate} autoFocus onChange={(event) => setRescheduleDate(event.target.value)} /></Field><Field><Label htmlFor={`${formId}-reschedule-start`}>Start</Label><Input id={`${formId}-reschedule-start`} type="time" value={rescheduleStart} onChange={(event) => setRescheduleStart(event.target.value)} /></Field><Field><Label htmlFor={`${formId}-reschedule-end`}>End</Label><Input id={`${formId}-reschedule-end`} type="time" value={rescheduleEnd} onChange={(event) => setRescheduleEnd(event.target.value)} /></Field></div><FieldHint className="mt-3">A linked task instance will be created on the destination date. This record remains as rescheduled history.</FieldHint><DialogFooter><Button variant="outline" onClick={() => setMode("main")}>Back</Button><Button onClick={submitReschedule}><CalendarClock /> Reschedule task</Button></DialogFooter></>;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <div className="mb-2 flex flex-wrap items-center gap-2"><Badge>{instance.snapshot.category}</Badge><Badge variant="outline" className="capitalize">{statusLabel(instance.status)}</Badge>{instance.scheduledStartOverride && <Badge variant="warning">Postponed</Badge>}</div>
          <DialogTitle>{instance.snapshot.title}</DialogTitle>
          <DialogDescription>{mode === "main" ? instance.snapshot.description || `${getEffectiveScheduledStart(instance) ?? "Anytime"} · ${formatDuration(plannedMinutes)} planned` : mode === "skip" ? "Record why this planned task will not be completed today." : mode === "postpone" ? "Move the task later today without changing its original planned time." : "Move this task to another date while preserving the full history chain."}</DialogDescription>
        </DialogHeader>
        {error && <FieldError className="mb-4 rounded-xl bg-destructive/5 p-3">{error}</FieldError>}
        {mode === "main" ? mainContent() : secondaryContent()}
      </DialogContent>
    </Dialog>
  );
}
