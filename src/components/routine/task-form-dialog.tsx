"use client";

import { useId, useMemo, useState } from "react";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toLocalDateKey } from "@/lib/dates";
import { createDefaultRecurrence, type RoutineTaskInput } from "@/lib/routines";
import { cn } from "@/lib/utils";
import type { Goal, Project, Routine, RoutineTask, TaskPriority, TaskType } from "@/types";

const DAYS = [
  { value: 1, short: "M", label: "Monday" },
  { value: 2, short: "T", label: "Tuesday" },
  { value: 3, short: "W", label: "Wednesday" },
  { value: 4, short: "T", label: "Thursday" },
  { value: 5, short: "F", label: "Friday" },
  { value: 6, short: "S", label: "Saturday" },
  { value: 0, short: "S", label: "Sunday" },
];

const CATEGORY_SUGGESTIONS = [
  "Planning",
  "Study",
  "Coding",
  "Projects",
  "Health",
  "Wellbeing",
  "Learning",
  "Personal",
];

interface TaskFormState {
  title: string;
  description: string;
  category: string;
  priority: TaskPriority;
  type: TaskType;
  scheduledStart: string;
  scheduledEnd: string;
  estimatedDuration: string;
  targetValue: string;
  targetUnit: string;
  isRecurring: boolean;
  frequency: "daily" | "weekly" | "custom";
  interval: string;
  daysOfWeek: number[];
  startDate: string;
  endDate: string;
  projectId: string;
  goalId: string;
}

function emptyTaskState(routine: Routine): TaskFormState {
  const recurrence = createDefaultRecurrence(
    routine.dayType,
    routine.customDays,
    toLocalDateKey(),
  );
  return {
    title: "",
    description: "",
    category: "Personal",
    priority: "medium",
    type: "duration",
    scheduledStart: "",
    scheduledEnd: "",
    estimatedDuration: "30",
    targetValue: "",
    targetUnit: "",
    isRecurring: true,
    frequency: recurrence.frequency,
    interval: String(recurrence.interval),
    daysOfWeek: recurrence.daysOfWeek,
    startDate: recurrence.startDate,
    endDate: "",
    projectId: "",
    goalId: "",
  };
}

function stateFromTask(task: RoutineTask): TaskFormState {
  return {
    title: task.title,
    description: task.description,
    category: task.category,
    priority: task.priority,
    type: task.type,
    scheduledStart: task.scheduledStart ?? "",
    scheduledEnd: task.scheduledEnd ?? "",
    estimatedDuration: task.estimatedDuration === null ? "" : String(task.estimatedDuration),
    targetValue: task.targetValue === null ? "" : String(task.targetValue),
    targetUnit: task.targetUnit ?? "",
    isRecurring: task.isRecurring,
    frequency: task.recurrence?.frequency ?? "daily",
    interval: String(task.recurrence?.interval ?? 1),
    daysOfWeek: task.recurrence?.daysOfWeek ?? [],
    startDate: task.recurrence?.startDate ?? toLocalDateKey(),
    endDate: task.recurrence?.endDate ?? "",
    projectId: task.projectId ?? "",
    goalId: task.goalId ?? "",
  };
}

function optionalNumber(value: string) {
  if (!value.trim()) return null;
  return Number(value);
}

interface TaskFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  routine: Routine;
  task?: RoutineTask | null;
  projects: Project[];
  goals: Goal[];
  onCreate: (routineId: string, input: RoutineTaskInput) => string;
  onUpdate: (taskId: string, input: RoutineTaskInput) => void;
}

export function TaskFormDialog({
  open,
  onOpenChange,
  routine,
  task = null,
  projects,
  goals,
  onCreate,
  onUpdate,
}: TaskFormDialogProps) {
  const formId = useId();
  const [form, setForm] = useState<TaskFormState>(() =>
    task ? stateFromTask(task) : emptyTaskState(routine),
  );
  const [error, setError] = useState<string | null>(null);

  const availableGoals = useMemo(() => {
    if (!form.projectId) return goals;
    return goals.filter((goal) => !goal.projectId || goal.projectId === form.projectId);
  }, [form.projectId, goals]);

  function toggleDay(day: number) {
    setForm((current) => ({
      ...current,
      daysOfWeek: current.daysOfWeek.includes(day)
        ? current.daysOfWeek.filter((value) => value !== day)
        : [...current.daysOfWeek, day],
    }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const duration = optionalNumber(form.estimatedDuration);
    const targetValue = optionalNumber(form.targetValue);
    const interval = Number(form.interval);

    if (!form.title.trim()) return setError("Give this task a title.");
    if (!form.category.trim()) return setError("Choose or enter a category.");
    if (duration !== null && (!Number.isFinite(duration) || duration < 0)) {
      return setError("Estimated duration must be zero or more.");
    }
    if (form.type === "quantity" && (!(targetValue && targetValue > 0) || !form.targetUnit.trim())) {
      return setError("Quantity tasks need a positive target and a unit.");
    }
    if (form.isRecurring && !form.startDate) {
      return setError("Choose a recurrence start date.");
    }
    if (form.isRecurring && (!Number.isInteger(interval) || interval < 1)) {
      return setError("Recurrence interval must be at least 1.");
    }
    if (
      form.isRecurring &&
      (form.frequency === "weekly" || form.frequency === "custom") &&
      form.daysOfWeek.length === 0
    ) {
      return setError("Choose at least one recurrence day.");
    }
    if (form.isRecurring && form.endDate && form.endDate < form.startDate) {
      return setError("Recurrence end date cannot be before its start date.");
    }

    const input: RoutineTaskInput = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category.trim(),
      priority: form.priority,
      type: form.type,
      scheduledStart: form.scheduledStart || null,
      scheduledEnd: form.scheduledEnd || null,
      estimatedDuration: duration,
      targetValue: form.type === "quantity" ? targetValue : null,
      targetUnit: form.type === "quantity" ? form.targetUnit.trim() : null,
      isRecurring: form.isRecurring,
      recurrence: form.isRecurring
        ? {
            frequency: form.frequency,
            interval,
            daysOfWeek: form.frequency === "daily" ? [] : [...form.daysOfWeek].sort((a, b) => a - b),
            startDate: form.startDate,
            endDate: form.endDate || null,
          }
        : null,
      projectId: form.projectId || null,
      goalId: form.goalId || null,
    };

    try {
      if (task) onUpdate(task.id, input);
      else onCreate(routine.id, input);
      onOpenChange(false);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "The task could not be saved.");
    }
  }

  const showRecurrenceDays =
    form.isRecurring && (form.frequency === "weekly" || form.frequency === "custom");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{task ? "Edit task" : "Add a routine task"}</DialogTitle>
            <DialogDescription>
              {task
                ? "Future daily instances will use these changes. Existing history stays unchanged."
                : `Add a reusable task to ${routine.name}.`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            <section className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-[minmax(0,1.5fr)_minmax(150px,0.7fr)]">
                <Field>
                  <Label htmlFor={`${formId}-title`}>Task title</Label>
                  <Input
                    id={`${formId}-title`}
                    value={form.title}
                    maxLength={180}
                    autoFocus
                    onChange={(event) => setForm({ ...form, title: event.target.value })}
                    placeholder="e.g. DSA practice"
                  />
                </Field>
                <Field>
                  <Label htmlFor={`${formId}-category`}>Category</Label>
                  <SuggestionInput
                    id={`${formId}-category`}
                    value={form.category}
                    maxLength={80}
                    suggestions={CATEGORY_SUGGESTIONS}
                    suggestionLabel="task category"
                    onValueChange={(category) => setForm({ ...form, category })}
                  />
                </Field>
              </div>

              <Field>
                <Label htmlFor={`${formId}-description`}>Description</Label>
                <Textarea
                  id={`${formId}-description`}
                  value={form.description}
                  maxLength={4000}
                  rows={2}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  placeholder="Optional context, definition of done, or instructions"
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <Label htmlFor={`${formId}-type`}>Tracking type</Label>
                  <Select
                    id={`${formId}-type`}
                    value={form.type}
                    onChange={(event) => setForm({ ...form, type: event.target.value as TaskType })}
                  >
                    <option value="time_block">Scheduled time block</option>
                    <option value="duration">Duration</option>
                    <option value="quantity">Quantity</option>
                    <option value="checklist">Simple completion</option>
                  </Select>
                </Field>
                <Field>
                  <Label htmlFor={`${formId}-priority`}>Priority</Label>
                  <Select
                    id={`${formId}-priority`}
                    value={form.priority}
                    onChange={(event) => setForm({ ...form, priority: event.target.value as TaskPriority })}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </Select>
                </Field>
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-muted/30 p-4">
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">Plan</h3>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                <Field>
                  <Label htmlFor={`${formId}-start`}>Start</Label>
                  <Input
                    id={`${formId}-start`}
                    type="time"
                    value={form.scheduledStart}
                    onChange={(event) => setForm({ ...form, scheduledStart: event.target.value })}
                  />
                </Field>
                <Field>
                  <Label htmlFor={`${formId}-end`}>End</Label>
                  <Input
                    id={`${formId}-end`}
                    type="time"
                    value={form.scheduledEnd}
                    onChange={(event) => setForm({ ...form, scheduledEnd: event.target.value })}
                  />
                </Field>
                <Field className="col-span-2 sm:col-span-1">
                  <Label htmlFor={`${formId}-duration`}>Estimate (min)</Label>
                  <Input
                    id={`${formId}-duration`}
                    type="number"
                    min="0"
                    step="5"
                    value={form.estimatedDuration}
                    onChange={(event) => setForm({ ...form, estimatedDuration: event.target.value })}
                  />
                </Field>
              </div>

              {form.type === "quantity" && (
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <Field>
                    <Label htmlFor={`${formId}-target`}>Target quantity</Label>
                    <Input
                      id={`${formId}-target`}
                      type="number"
                      min="0.01"
                      step="any"
                      value={form.targetValue}
                      onChange={(event) => setForm({ ...form, targetValue: event.target.value })}
                      placeholder="20"
                    />
                  </Field>
                  <Field>
                    <Label htmlFor={`${formId}-unit`}>Unit</Label>
                    <Input
                      id={`${formId}-unit`}
                      value={form.targetUnit}
                      maxLength={40}
                      onChange={(event) => setForm({ ...form, targetUnit: event.target.value })}
                      placeholder="problems"
                    />
                  </Field>
                </div>
              )}
            </section>

            <section className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-border p-4">
                <div>
                  <Label htmlFor={`${formId}-recurring`}>Recurring task</Label>
                  <FieldHint>Generate this task again according to its schedule.</FieldHint>
                </div>
                <Switch
                  id={`${formId}-recurring`}
                  checked={form.isRecurring}
                  onCheckedChange={(isRecurring) => setForm({ ...form, isRecurring })}
                />
              </div>

              {form.isRecurring && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field>
                    <Label htmlFor={`${formId}-frequency`}>Frequency</Label>
                    <Select
                      id={`${formId}-frequency`}
                      value={form.frequency}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          frequency: event.target.value as TaskFormState["frequency"],
                        })
                      }
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="custom">Custom</option>
                    </Select>
                  </Field>
                  <Field>
                    <Label htmlFor={`${formId}-interval`}>Every</Label>
                    <Input
                      id={`${formId}-interval`}
                      type="number"
                      min="1"
                      step="1"
                      value={form.interval}
                      onChange={(event) => setForm({ ...form, interval: event.target.value })}
                    />
                  </Field>
                  <Field>
                    <Label htmlFor={`${formId}-start-date`}>Starting</Label>
                    <Input
                      id={`${formId}-start-date`}
                      type="date"
                      value={form.startDate}
                      onChange={(event) => setForm({ ...form, startDate: event.target.value })}
                    />
                  </Field>
                </div>
              )}

              {showRecurrenceDays && (
                <Field>
                  <Label>Repeat on</Label>
                  <div className="flex flex-wrap gap-2">
                    {DAYS.map((day) => {
                      const selected = form.daysOfWeek.includes(day.value);
                      return (
                        <button
                          key={day.label}
                          type="button"
                          title={day.label}
                          aria-label={day.label}
                          aria-pressed={selected}
                          onClick={() => toggleDay(day.value)}
                          className={cn(
                            "grid size-9 place-items-center rounded-xl border text-xs font-bold transition-colors",
                            selected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-background text-muted-foreground hover:bg-muted",
                          )}
                        >
                          {day.short}
                        </button>
                      );
                    })}
                  </div>
                </Field>
              )}

              {form.isRecurring && (
                <Field className="max-w-[220px]">
                  <Label htmlFor={`${formId}-end-date`}>End date</Label>
                  <Input
                    id={`${formId}-end-date`}
                    type="date"
                    min={form.startDate}
                    value={form.endDate}
                    onChange={(event) => setForm({ ...form, endDate: event.target.value })}
                  />
                  <FieldHint>Optional—leave blank for no end date.</FieldHint>
                </Field>
              )}
            </section>

            {(projects.length > 0 || goals.length > 0) && (
              <section className="grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
                <Field>
                  <Label htmlFor={`${formId}-project`}>Project</Label>
                  <Select
                    id={`${formId}-project`}
                    value={form.projectId}
                    onChange={(event) => setForm({ ...form, projectId: event.target.value, goalId: "" })}
                  >
                    <option value="">No project</option>
                    {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
                  </Select>
                </Field>
                <Field>
                  <Label htmlFor={`${formId}-goal`}>Goal</Label>
                  <Select
                    id={`${formId}-goal`}
                    value={form.goalId}
                    onChange={(event) => setForm({ ...form, goalId: event.target.value })}
                  >
                    <option value="">No goal</option>
                    {availableGoals.map((goal) => <option key={goal.id} value={goal.id}>{goal.title}</option>)}
                  </Select>
                </Field>
              </section>
            )}

            {error && <FieldError>{error}</FieldError>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">{task ? "Save task" : "Add task"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
