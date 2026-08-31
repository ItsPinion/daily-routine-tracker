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
import { Select } from "@/components/ui/select";
import { SuggestionInput } from "@/components/ui/suggestion-input";
import { Textarea } from "@/components/ui/textarea";
import type { GoalInput } from "@/lib/goals";
import type { Goal, GoalProgressMode, GoalStatus, Project } from "@/types";

const UNIT_SUGGESTIONS = ["hours", "minutes", "tasks", "sessions", "problems", "pages", "kilometers"];

interface GoalFormState {
  title: string;
  description: string;
  targetValue: string;
  manualValue: string;
  unit: string;
  deadline: string;
  status: GoalStatus;
  progressMode: GoalProgressMode;
  projectId: string;
}

function initialState(goal: Goal | null): GoalFormState {
  if (goal) {
    return {
      title: goal.title,
      description: goal.description,
      targetValue: String(goal.targetValue),
      manualValue: String(goal.manualValue),
      unit: goal.unit,
      deadline: goal.deadline ?? "",
      status: goal.status,
      progressMode: goal.progressMode,
      projectId: goal.projectId ?? "",
    };
  }
  return {
    title: "",
    description: "",
    targetValue: "30",
    manualValue: "0",
    unit: "hours",
    deadline: "",
    status: "not_started",
    progressMode: "manual",
    projectId: "",
  };
}

interface GoalFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goal?: Goal | null;
  projects: Project[];
  onCreate: (input: GoalInput) => string;
  onUpdate: (goalId: string, input: GoalInput) => void;
}

export function GoalFormDialog({
  open,
  onOpenChange,
  goal = null,
  projects,
  onCreate,
  onUpdate,
}: GoalFormDialogProps) {
  const formId = useId();
  const [form, setForm] = useState<GoalFormState>(() => initialState(goal));
  const [error, setError] = useState<string | null>(null);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const targetValue = Number(form.targetValue);
    const manualValue = Number(form.manualValue || 0);
    if (!form.title.trim()) return setError("Give this goal a name.");
    if (!Number.isFinite(targetValue) || targetValue <= 0) return setError("Target must be greater than zero.");
    if (!Number.isFinite(manualValue) || manualValue < 0) return setError("Manual progress cannot be negative.");
    if (!form.unit.trim()) return setError("Add a progress unit.");

    const input: GoalInput = {
      title: form.title.trim(),
      description: form.description.trim(),
      targetValue,
      manualValue: form.progressMode === "linked_tasks" ? 0 : manualValue,
      unit: form.unit.trim(),
      deadline: form.deadline || null,
      status: form.status,
      progressMode: form.progressMode,
      projectId: form.projectId || null,
    };

    try {
      if (goal) onUpdate(goal.id, input);
      else onCreate(input);
      onOpenChange(false);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "The goal could not be saved.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{goal ? "Edit goal" : "Create a goal"}</DialogTitle>
            <DialogDescription>Define a measurable outcome and choose how progress should be maintained.</DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            <Field>
              <Label htmlFor={`${formId}-title`}>Goal name</Label>
              <Input id={`${formId}-title`} value={form.title} maxLength={180} autoFocus onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. Complete 30 hours of React practice" />
            </Field>
            <Field>
              <Label htmlFor={`${formId}-description`}>Description</Label>
              <Textarea id={`${formId}-description`} value={form.description} maxLength={4000} rows={3} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Why this matters and what completion means" />
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field>
                <Label htmlFor={`${formId}-target`}>Target</Label>
                <Input id={`${formId}-target`} type="number" min="0.01" step="any" value={form.targetValue} onChange={(event) => setForm({ ...form, targetValue: event.target.value })} />
              </Field>
              <Field>
                <Label htmlFor={`${formId}-unit`}>Unit</Label>
                <SuggestionInput
                  id={`${formId}-unit`}
                  value={form.unit}
                  maxLength={40}
                  suggestions={UNIT_SUGGESTIONS}
                  suggestionLabel="goal unit"
                  onValueChange={(unit) => setForm({ ...form, unit })}
                />
              </Field>
            </div>

            <Field>
              <Label htmlFor={`${formId}-mode`}>Progress source</Label>
              <Select id={`${formId}-mode`} value={form.progressMode} onChange={(event) => setForm({ ...form, progressMode: event.target.value as GoalProgressMode })}>
                <option value="manual">Manual progress only</option>
                <option value="linked_tasks">Linked task activity only</option>
                <option value="combined">Manual baseline + linked tasks</option>
              </Select>
              <FieldHint>Hours and minutes use tracked duration. Matching quantity units use completed quantity. Tasks and sessions count completed linked tasks.</FieldHint>
            </Field>

            {form.progressMode !== "linked_tasks" && (
              <Field>
                <Label htmlFor={`${formId}-manual`}>{form.progressMode === "combined" ? "Manual baseline" : "Current progress"}</Label>
                <Input id={`${formId}-manual`} type="number" min="0" step="any" value={form.manualValue} onChange={(event) => setForm({ ...form, manualValue: event.target.value })} />
              </Field>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <Label htmlFor={`${formId}-deadline`}>Deadline</Label>
                <Input id={`${formId}-deadline`} type="date" value={form.deadline} onChange={(event) => setForm({ ...form, deadline: event.target.value })} />
              </Field>
              <Field>
                <Label htmlFor={`${formId}-status`}>Status</Label>
                <Select id={`${formId}-status`} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as GoalStatus })}>
                  <option value="not_started">Not started</option>
                  <option value="in_progress">In progress</option>
                  <option value="paused">Paused</option>
                  <option value="completed">Completed</option>
                </Select>
              </Field>
            </div>

            {projects.length > 0 && (
              <Field>
                <Label htmlFor={`${formId}-project`}>Project</Label>
                <Select id={`${formId}-project`} value={form.projectId} onChange={(event) => setForm({ ...form, projectId: event.target.value })}>
                  <option value="">No project</option>
                  {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
                </Select>
              </Field>
            )}

            {error && <FieldError>{error}</FieldError>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">{goal ? "Save changes" : "Create goal"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
