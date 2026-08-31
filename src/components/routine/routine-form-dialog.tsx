"use client";

import { useId, useState } from "react";
import { ArrowLeft, BookOpen, CalendarDays, GraduationCap, Plus, Sparkles } from "lucide-react";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  ROUTINE_TEMPLATES,
  getRoutineTemplate,
  type CreateRoutineInput,
  type RoutineInput,
  type RoutineTemplateId,
} from "@/lib/routines";
import { cn } from "@/lib/utils";
import type { Routine, RoutineDayType } from "@/types";

const DAYS = [
  { value: 1, short: "M", label: "Monday" },
  { value: 2, short: "T", label: "Tuesday" },
  { value: 3, short: "W", label: "Wednesday" },
  { value: 4, short: "T", label: "Thursday" },
  { value: 5, short: "F", label: "Friday" },
  { value: 6, short: "S", label: "Saturday" },
  { value: 0, short: "S", label: "Sunday" },
];

const COLORS = ["#5050c5", "#216b57", "#c46b43", "#3d7bb6", "#b45a78", "#777588"];
const TEMPLATE_ICONS = {
  college: GraduationCap,
  weekend: CalendarDays,
  exam: BookOpen,
  project: Sparkles,
  custom: Plus,
} as const;

interface RoutineFormState {
  name: string;
  description: string;
  dayType: RoutineDayType;
  customDays: number[];
  isActive: boolean;
  color: string;
}

const EMPTY_FORM: RoutineFormState = {
  name: "",
  description: "",
  dayType: "any",
  customDays: [],
  isActive: true,
  color: "#5050c5",
};

function stateFromRoutine(routine: Routine): RoutineFormState {
  return {
    name: routine.name,
    description: routine.description,
    dayType: routine.dayType,
    customDays: routine.customDays,
    isActive: routine.isActive,
    color: routine.color,
  };
}

interface RoutineFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  routine?: Routine | null;
  onCreate: (input: CreateRoutineInput) => string;
  onUpdate: (routineId: string, input: RoutineInput) => void;
  onSaved?: (routineId: string) => void;
}

export function RoutineFormDialog({
  open,
  onOpenChange,
  routine = null,
  onCreate,
  onUpdate,
  onSaved,
}: RoutineFormDialogProps) {
  const formId = useId();
  const isEditing = Boolean(routine);
  const [templateId, setTemplateId] = useState<RoutineTemplateId | null>(routine ? "custom" : null);
  const [form, setForm] = useState<RoutineFormState>(() =>
    routine ? stateFromRoutine(routine) : EMPTY_FORM,
  );
  const [error, setError] = useState<string | null>(null);

  function selectTemplate(selectedId: RoutineTemplateId) {
    const template = getRoutineTemplate(selectedId);
    setTemplateId(selectedId);
    setForm({
      name: template.name,
      description: template.description,
      dayType: template.dayType,
      customDays: [...template.customDays],
      isActive: true,
      color: template.color,
    });
  }

  function toggleDay(day: number) {
    setForm((current) => ({
      ...current,
      customDays: current.customDays.includes(day)
        ? current.customDays.filter((value) => value !== day)
        : [...current.customDays, day],
    }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!form.name.trim()) {
      setError("Give this routine a name.");
      return;
    }
    if (form.dayType === "custom" && form.customDays.length === 0) {
      setError("Choose at least one day for a custom routine.");
      return;
    }

    const input: RoutineInput = {
      ...form,
      name: form.name.trim(),
      description: form.description.trim(),
      customDays: form.dayType === "custom" ? form.customDays : [],
    };

    try {
      let savedId: string;
      if (routine) {
        onUpdate(routine.id, input);
        savedId = routine.id;
      } else {
        savedId = onCreate({ ...input, templateId: templateId ?? "custom" });
      }
      onSaved?.(savedId);
      onOpenChange(false);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "The routine could not be saved.");
    }
  }

  const showTemplatePicker = !isEditing && templateId === null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn(showTemplatePicker && "sm:max-w-2xl")}>
        {showTemplatePicker ? (
          <>
            <DialogHeader>
              <DialogTitle>Choose a starting point</DialogTitle>
              <DialogDescription>
                Start with a proven structure, then make every task and time your own.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-3 sm:grid-cols-2">
              {ROUTINE_TEMPLATES.map((template) => {
                const Icon = TEMPLATE_ICONS[template.id];
                return (
                  <button
                    key={template.id}
                    type="button"
                    onClick={() => selectTemplate(template.id)}
                    className={cn(
                      "group flex items-start gap-4 rounded-2xl border border-border p-4 text-left outline-none transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring",
                      template.id === "custom" && "sm:col-span-2",
                    )}
                  >
                    <span
                      className="grid size-10 shrink-0 place-items-center rounded-xl text-white shadow-sm"
                      style={{ backgroundColor: template.color }}
                    >
                      <Icon className="size-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{template.name}</span>
                      <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                        {template.shortDescription}
                      </span>
                      <span className="mt-2 block text-[0.625rem] font-bold uppercase tracking-wider text-primary">
                        {template.tasks.length ? `${template.tasks.length} tasks` : "Blank canvas"}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <form id={formId} onSubmit={handleSubmit}>
            <DialogHeader>
              {!isEditing && (
                <button
                  type="button"
                  onClick={() => setTemplateId(null)}
                  className="mb-2 flex w-fit items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
                >
                  <ArrowLeft className="size-3.5" /> Back to templates
                </button>
              )}
              <DialogTitle>{isEditing ? "Edit routine" : "Shape your routine"}</DialogTitle>
              <DialogDescription>
                {isEditing
                  ? "Changes apply to future days. Existing daily records stay unchanged."
                  : `Starting with ${getRoutineTemplate(templateId ?? "custom").name}. You can edit every detail.`}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5">
              <Field>
                <Label htmlFor={`${formId}-name`}>Routine name</Label>
                <Input
                  id={`${formId}-name`}
                  value={form.name}
                  maxLength={120}
                  autoFocus
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  placeholder="e.g. College day"
                />
              </Field>

              <Field>
                <Label htmlFor={`${formId}-description`}>Description</Label>
                <Textarea
                  id={`${formId}-description`}
                  value={form.description}
                  maxLength={2000}
                  rows={3}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  placeholder="What is this routine designed to help you do?"
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <Label htmlFor={`${formId}-day-type`}>Schedule</Label>
                  <Select
                    id={`${formId}-day-type`}
                    value={form.dayType}
                    onChange={(event) =>
                      setForm({ ...form, dayType: event.target.value as RoutineDayType })
                    }
                  >
                    <option value="any">Any day</option>
                    <option value="weekday">Weekdays</option>
                    <option value="weekend">Weekends</option>
                    <option value="custom">Custom days</option>
                  </Select>
                </Field>
                <Field>
                  <Label>Color</Label>
                  <div className="flex h-10 items-center gap-2">
                    {COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        aria-label={`Use color ${color}`}
                        aria-pressed={form.color === color}
                        onClick={() => setForm({ ...form, color })}
                        className={cn(
                          "size-7 rounded-full border-2 border-card shadow-sm outline-none ring-offset-2 transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring",
                          form.color === color && "ring-2 ring-foreground/25",
                        )}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </Field>
              </div>

              {form.dayType === "custom" && (
                <Field>
                  <Label>Repeat on</Label>
                  <div className="flex flex-wrap gap-2">
                    {DAYS.map((day) => {
                      const selected = form.customDays.includes(day.value);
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

              <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 p-4">
                <div>
                  <Label htmlFor={`${formId}-active`}>Active routine</Label>
                  <FieldHint>Active routines can be used when planning a day.</FieldHint>
                </div>
                <Switch
                  id={`${formId}-active`}
                  checked={form.isActive}
                  onCheckedChange={(isActive) => setForm({ ...form, isActive })}
                />
              </div>

              {error && <FieldError>{error}</FieldError>}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit">{isEditing ? "Save changes" : "Create routine"}</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
