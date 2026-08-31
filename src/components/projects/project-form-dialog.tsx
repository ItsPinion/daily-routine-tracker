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
import type { ProjectInput } from "@/lib/projects";
import { cn } from "@/lib/utils";
import type { Project, ProjectProgressMode, ProjectStatus } from "@/types";

const COLORS = ["#5050c5", "#216b57", "#c46b43", "#3d7bb6", "#b45a78", "#777588"];
const CATEGORIES = ["Projects", "Coding", "Study", "Personal", "Work", "Creative"];

interface ProjectFormState {
  name: string;
  description: string;
  category: string;
  status: ProjectStatus;
  progressMode: ProjectProgressMode;
  manualProgress: string;
  color: string;
}

function initialState(project: Project | null): ProjectFormState {
  if (project) {
    return {
      name: project.name,
      description: project.description,
      category: project.category,
      status: project.status,
      progressMode: project.progressMode,
      manualProgress: String(project.manualProgress),
      color: project.color,
    };
  }
  return {
    name: "",
    description: "",
    category: "Projects",
    status: "active",
    progressMode: "manual",
    manualProgress: "0",
    color: "#5050c5",
  };
}

interface ProjectFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project?: Project | null;
  onCreate: (input: ProjectInput) => string;
  onUpdate: (projectId: string, input: ProjectInput) => void;
}

export function ProjectFormDialog({
  open,
  onOpenChange,
  project = null,
  onCreate,
  onUpdate,
}: ProjectFormDialogProps) {
  const formId = useId();
  const [form, setForm] = useState<ProjectFormState>(() => initialState(project));
  const [error, setError] = useState<string | null>(null);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const manualProgress = Number(form.manualProgress || 0);
    if (!form.name.trim()) return setError("Give this project a name.");
    if (!form.category.trim()) return setError("Add a project category.");
    if (!Number.isFinite(manualProgress) || manualProgress < 0 || manualProgress > 100) {
      return setError("Manual progress must be between 0 and 100.");
    }

    const input: ProjectInput = {
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category.trim(),
      status: form.status,
      progressMode: form.progressMode,
      manualProgress,
      color: form.color,
    };

    try {
      if (project) onUpdate(project.id, input);
      else onCreate(input);
      onOpenChange(false);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "The project could not be saved.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{project ? "Edit project" : "Create a project"}</DialogTitle>
            <DialogDescription>Group related tasks and track progress, time, and execution history.</DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            <Field>
              <Label htmlFor={`${formId}-name`}>Project name</Label>
              <Input id={`${formId}-name`} value={form.name} maxLength={140} autoFocus onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Portfolio redesign" />
            </Field>
            <Field>
              <Label htmlFor={`${formId}-description`}>Description</Label>
              <Textarea id={`${formId}-description`} value={form.description} maxLength={4000} rows={3} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Outcome, scope, or definition of done" />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <Label htmlFor={`${formId}-category`}>Category</Label>
                <SuggestionInput
                  id={`${formId}-category`}
                  value={form.category}
                  maxLength={80}
                  suggestions={CATEGORIES}
                  suggestionLabel="project category"
                  onValueChange={(category) => setForm({ ...form, category })}
                />
              </Field>
              <Field>
                <Label htmlFor={`${formId}-status`}>Status</Label>
                <Select id={`${formId}-status`} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as ProjectStatus })}>
                  <option value="active">Active</option>
                  <option value="on_hold">On hold</option>
                  <option value="completed">Completed</option>
                  <option value="archived">Archived</option>
                </Select>
              </Field>
            </div>

            <Field>
              <Label htmlFor={`${formId}-mode`}>Progress source</Label>
              <Select id={`${formId}-mode`} value={form.progressMode} onChange={(event) => setForm({ ...form, progressMode: event.target.value as ProjectProgressMode })}>
                <option value="manual">Manual project progress</option>
                <option value="task_completion">Linked task completion</option>
              </Select>
              <FieldHint>Linked progress is the average saved progress of historical task instances assigned to this project.</FieldHint>
            </Field>

            {form.progressMode === "manual" && (
              <Field>
                <Label htmlFor={`${formId}-progress`}>Project progress (%)</Label>
                <Input id={`${formId}-progress`} type="number" min="0" max="100" step="1" value={form.manualProgress} onChange={(event) => setForm({ ...form, manualProgress: event.target.value })} />
              </Field>
            )}

            <Field>
              <Label>Color</Label>
              <div className="flex flex-wrap gap-2">{COLORS.map((color) => <button key={color} type="button" aria-label={`Use color ${color}`} aria-pressed={form.color === color} onClick={() => setForm({ ...form, color })} className={cn("size-8 rounded-full border-2 border-card shadow-sm ring-offset-2 hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring", form.color === color && "ring-2 ring-foreground/25")} style={{ backgroundColor: color }} />)}</div>
            </Field>

            {error && <FieldError>{error}</FieldError>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">{project ? "Save changes" : "Create project"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
