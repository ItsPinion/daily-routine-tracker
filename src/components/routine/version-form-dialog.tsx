"use client";

import { useId, useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { addDaysToDateKey, toLocalDateKey } from "@/lib/dates";
import type { RoutineVersionInput } from "@/lib/experiments";
import type { Routine, RoutineVersion } from "@/types";

interface VersionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  routine: Routine;
  routineTaskCount: number;
  versions: RoutineVersion[];
  version?: RoutineVersion | null;
  onCreate: (routineId: string, input: RoutineVersionInput) => string;
  onUpdate: (versionId: string, input: Pick<RoutineVersionInput, "name" | "notes">) => void;
}

export function VersionFormDialog({
  open,
  onOpenChange,
  routine,
  routineTaskCount,
  versions,
  version = null,
  onCreate,
  onUpdate,
}: VersionFormDialogProps) {
  const formId = useId();
  const sorted = [...versions].sort((a, b) => a.activeFrom.localeCompare(b.activeFrom));
  const latest = sorted.at(-1);
  const nextNumber = Math.max(0, ...versions.map((item) => item.versionNumber)) + 1;
  const earliestNext = latest ? addDaysToDateKey(latest.activeFrom, 1) : "";
  const defaultStart = latest
    ? (toLocalDateKey() > earliestNext ? toLocalDateKey() : earliestNext)
    : toLocalDateKey();
  const [name, setName] = useState(version?.name ?? `${routine.name} v${nextNumber}`);
  const [notes, setNotes] = useState(version?.notes ?? "");
  const [activeFrom, setActiveFrom] = useState(version?.activeFrom ?? defaultStart);
  const [error, setError] = useState<string | null>(null);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!name.trim()) return setError("Give this version a name.");
    if (!version && !activeFrom) return setError("Choose a start date.");

    try {
      if (version) onUpdate(version.id, { name: name.trim(), notes: notes.trim() });
      else onCreate(routine.id, { name: name.trim(), notes: notes.trim(), activeFrom });
      onOpenChange(false);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "The version could not be saved.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{version ? "Edit routine version" : `Capture ${routine.name}`}</DialogTitle>
            <DialogDescription>{version ? "Update the label and experiment notes without changing its frozen configuration." : "Capture the routine’s current configuration as the next experiment version."}</DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            <div className="rounded-xl border border-primary/12 bg-primary/[0.045] p-4"><p className="text-xs font-semibold">Snapshot contents</p><p className="mt-1 text-[0.6875rem] leading-5 text-muted-foreground">{routineTaskCount} current task templates, routine schedule, descriptions, priorities, recurrence, project links, and goal links.</p></div>
            <Field><Label htmlFor={`${formId}-name`}>Version name</Label><Input id={`${formId}-name`} value={name} maxLength={120} autoFocus onChange={(event) => setName(event.target.value)} /></Field>
            {!version && <Field><Label htmlFor={`${formId}-start`}>Effective from</Label><Input id={`${formId}-start`} type="date" min={earliestNext || undefined} value={activeFrom} onChange={(event) => setActiveFrom(event.target.value)} /><FieldHint>Existing plans in this date range will be attributed to this version. The previous version closes the day before.</FieldHint></Field>}
            <Field><Label htmlFor={`${formId}-notes`}>Experiment notes</Label><Textarea id={`${formId}-notes`} value={notes} maxLength={4000} rows={4} onChange={(event) => setNotes(event.target.value)} placeholder="What changed, and what do you expect to improve?" /></Field>
            {error && <FieldError>{error}</FieldError>}
          </div>

          <DialogFooter><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit">{version ? "Save notes" : "Capture version"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
