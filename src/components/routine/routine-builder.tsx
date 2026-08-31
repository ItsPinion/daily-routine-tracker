"use client";

import { useMemo, useState } from "react";
import {
  AlarmClock,
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  Clock3,
  Edit3,
  Flag,
  Plus,
  Repeat2,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useAppData } from "@/hooks/use-app-data";
import { useRoutines } from "@/hooks/use-routines";
import { cn } from "@/lib/utils";
import type { Routine, RoutineTask } from "@/types";
import { RoutineFormDialog } from "./routine-form-dialog";
import { TaskFormDialog } from "./task-form-dialog";

const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function routineSchedule(routine: Routine) {
  if (routine.dayType === "any") return "Any day";
  if (routine.dayType === "weekday") return "Mon–Fri";
  if (routine.dayType === "weekend") return "Sat–Sun";
  return routine.customDays.map((day) => DAY_SHORT[day]).join(", ");
}

function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

function taskTypeLabel(task: RoutineTask) {
  if (task.type === "time_block") return "Time block";
  if (task.type === "duration") return "Duration";
  if (task.type === "quantity") return `${task.targetValue ?? 0} ${task.targetUnit ?? "units"}`;
  return "Completion";
}

function priorityVariant(priority: RoutineTask["priority"]): "warning" | "default" | "muted" {
  if (priority === "critical") return "warning";
  if (priority === "high") return "default";
  return "muted";
}

function RoutineListItem({
  routine,
  taskCount,
  selected,
  isDefault,
  onSelect,
}: {
  routine: Routine;
  taskCount: number;
  selected: boolean;
  isDefault: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "w-full rounded-xl border p-3.5 text-left outline-none transition-all focus-visible:ring-2 focus-visible:ring-ring",
        selected
          ? "border-primary/25 bg-primary/[0.065] shadow-sm"
          : "border-transparent hover:border-border hover:bg-muted/55",
      )}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 size-3 shrink-0 rounded-full shadow-sm" style={{ backgroundColor: routine.color }} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-semibold">{routine.name}</p>
            {isDefault && <span className="text-[0.5625rem] font-bold uppercase tracking-wider text-primary">Default</span>}
          </div>
          <p className="mt-1 text-[0.6875rem] text-muted-foreground">
            {routineSchedule(routine)} · {taskCount} {taskCount === 1 ? "task" : "tasks"}
          </p>
        </div>
        <span
          className={cn("mt-1.5 size-1.5 rounded-full", routine.isActive ? "bg-success" : "bg-border-strong")}
          title={routine.isActive ? "Active" : "Inactive"}
        />
      </div>
    </button>
  );
}

function TaskRow({
  task,
  index,
  total,
  onEdit,
  onDelete,
  onMove,
}: {
  task: RoutineTask;
  index: number;
  total: number;
  onEdit: () => void;
  onDelete: () => void;
  onMove: (direction: "up" | "down") => void;
}) {
  const timeLabel = task.scheduledStart
    ? `${task.scheduledStart}${task.scheduledEnd ? ` – ${task.scheduledEnd}` : ""}`
    : "Flexible";

  return (
    <div className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-4 py-3.5 last:border-b-0 sm:grid-cols-[54px_100px_minmax(0,1fr)_auto] sm:px-5">
      <div className="flex flex-col gap-0.5 sm:order-none">
        <button
          type="button"
          onClick={() => onMove("up")}
          disabled={index === 0}
          aria-label={`Move ${task.title} earlier`}
          className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-20"
        >
          <ArrowUp className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onMove("down")}
          disabled={index === total - 1}
          aria-label={`Move ${task.title} later`}
          className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-20"
        >
          <ArrowDown className="size-3.5" />
        </button>
      </div>

      <div className="hidden sm:block">
        <p className="font-mono text-[0.6875rem] font-semibold text-foreground">{timeLabel}</p>
        <p className="mt-1 text-[0.625rem] text-muted-foreground">
          {task.estimatedDuration === null ? "No estimate" : formatDuration(task.estimatedDuration)}
        </p>
      </div>

      <button type="button" onClick={onEdit} className="min-w-0 text-left outline-none">
        <div className="flex items-center gap-2">
          <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-muted text-[0.625rem] font-bold text-muted-foreground">
            {index + 1}
          </span>
          <p className="truncate text-sm font-semibold tracking-[-0.01em] group-hover:text-primary">{task.title}</p>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 pl-8 text-[0.625rem] text-muted-foreground">
          <span className="sm:hidden">{timeLabel}</span>
          <span className="sm:hidden">·</span>
          <span>{task.category}</span>
          <span>·</span>
          <span>{taskTypeLabel(task)}</span>
          {task.isRecurring && <Repeat2 className="size-3" aria-label="Recurring" />}
        </div>
      </button>

      <div className="flex items-center gap-1">
        <Badge variant={priorityVariant(task.priority)} className="hidden capitalize md:inline-flex">
          {task.priority}
        </Badge>
        <Button variant="ghost" size="icon" onClick={onEdit} aria-label={`Edit ${task.title}`} className="size-8">
          <Edit3 />
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Delete ${task.title}`}
              className="size-8 hover:bg-destructive/8 hover:text-destructive"
            >
              <Trash2 />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete “{task.title}”?</AlertDialogTitle>
              <AlertDialogDescription>
                This removes the task from future uses of this routine. Historical daily records remain unchanged.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep task</AlertDialogCancel>
              <AlertDialogAction destructive onClick={onDelete}>Delete task</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}

function BuilderLoading() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 lg:px-9 xl:px-12">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="mt-3 h-5 w-96 max-w-full" />
        <div className="mt-7 grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
          <Skeleton className="h-[420px]" />
          <Skeleton className="h-[620px]" />
        </div>
      </div>
    </AppShell>
  );
}

export function RoutineBuilder() {
  const { status } = useAppData();
  const {
    routines,
    tasks,
    projects,
    goals,
    defaultRoutineId,
    createRoutine,
    updateRoutine,
    deleteRoutine,
    setRoutineActive,
    setDefaultRoutine,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
  } = useRoutines();
  const [selectedRoutineId, setSelectedRoutineId] = useState<string | null>(null);
  const [routineDialogOpen, setRoutineDialogOpen] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState<Routine | null>(null);
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<RoutineTask | null>(null);

  const selectedRoutine =
    routines.find((routine) => routine.id === selectedRoutineId) ??
    routines.find((routine) => routine.id === defaultRoutineId) ??
    routines[0] ??
    null;
  const selectedTasks = useMemo(
    () =>
      tasks
        .filter((task) => task.routineId === selectedRoutine?.id)
        .sort((a, b) => a.order - b.order),
    [selectedRoutine?.id, tasks],
  );
  const plannedMinutes = selectedTasks.reduce(
    (total, task) => total + (task.estimatedDuration ?? 0),
    0,
  );

  if (status === "initializing") return <BuilderLoading />;

  function openCreateRoutine() {
    setEditingRoutine(null);
    setRoutineDialogOpen(true);
  }

  function openEditRoutine() {
    if (!selectedRoutine) return;
    setEditingRoutine(selectedRoutine);
    setRoutineDialogOpen(true);
  }

  function openCreateTask() {
    setEditingTask(null);
    setTaskDialogOpen(true);
  }

  function openEditTask(task: RoutineTask) {
    setEditingTask(task);
    setTaskDialogOpen(true);
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9 xl:px-12">
        <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge variant="outline" className="mb-3">Routine builder</Badge>
            <h1 className="text-[2rem] font-bold leading-tight tracking-[-0.045em] sm:text-[2.45rem]">
              Design your defaults<span className="text-primary">.</span>
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-[0.9375rem]">
              Build the structure once, then adjust what actually happens each day without rewriting history.
            </p>
          </div>
          <Button size="lg" onClick={openCreateRoutine}>
            <Plus /> New routine
          </Button>
        </header>

        <section className="mt-7 grid gap-3 sm:grid-cols-3" aria-label="Routine summary">
          <Card>
            <CardContent className="flex items-center gap-3 py-4 sm:py-4">
              <span className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary"><Repeat2 className="size-4" /></span>
              <div><p className="text-xl font-bold tracking-[-0.03em]">{routines.length}</p><p className="text-[0.6875rem] text-muted-foreground">Total routines</p></div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 py-4 sm:py-4">
              <span className="grid size-9 place-items-center rounded-xl bg-success/10 text-success"><Check className="size-4" /></span>
              <div><p className="text-xl font-bold tracking-[-0.03em]">{routines.filter((routine) => routine.isActive).length}</p><p className="text-[0.6875rem] text-muted-foreground">Active routines</p></div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 py-4 sm:py-4">
              <span className="grid size-9 place-items-center rounded-xl bg-warning/10 text-warning-foreground"><AlarmClock className="size-4" /></span>
              <div><p className="text-xl font-bold tracking-[-0.03em]">{tasks.length}</p><p className="text-[0.6875rem] text-muted-foreground">Task templates</p></div>
            </CardContent>
          </Card>
        </section>

        <div className="mt-4 grid items-start gap-4 lg:grid-cols-[290px_minmax(0,1fr)]">
          <Card className="lg:sticky lg:top-5">
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
              <div>
                <CardTitle>Your routines</CardTitle>
                <CardDescription>Select one to edit.</CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={openCreateRoutine} aria-label="Create routine">
                <Plus />
              </Button>
            </CardHeader>
            <CardContent className="space-y-1 px-3 pb-3 sm:px-3 sm:pb-3">
              {routines.length ? (
                routines.map((routine) => (
                  <RoutineListItem
                    key={routine.id}
                    routine={routine}
                    taskCount={tasks.filter((task) => task.routineId === routine.id).length}
                    selected={routine.id === selectedRoutine?.id}
                    isDefault={routine.id === defaultRoutineId}
                    onSelect={() => setSelectedRoutineId(routine.id)}
                  />
                ))
              ) : (
                <div className="px-4 py-9 text-center">
                  <span className="mx-auto grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary"><Sparkles className="size-5" /></span>
                  <p className="mt-3 text-sm font-semibold">No routines yet</p>
                  <p className="mt-1.5 text-xs leading-5 text-muted-foreground">Choose a template or begin with a blank routine.</p>
                  <Button size="sm" className="mt-4" onClick={openCreateRoutine}><Plus /> Create routine</Button>
                </div>
              )}
            </CardContent>
          </Card>

          {selectedRoutine ? (
            <Card className="overflow-hidden">
              <CardHeader className="border-b border-border bg-[linear-gradient(135deg,rgba(80,80,197,0.055),transparent_55%)]">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="size-3 rounded-full" style={{ backgroundColor: selectedRoutine.color }} />
                      <CardTitle className="text-xl">{selectedRoutine.name}</CardTitle>
                      {selectedRoutine.id === defaultRoutineId && <Badge>Default</Badge>}
                      <Badge variant={selectedRoutine.isActive ? "success" : "muted"}>
                        {selectedRoutine.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <CardDescription className="mt-2 max-w-2xl">{selectedRoutine.description || "No description added."}</CardDescription>
                  </div>
                  <div className="flex items-center gap-1 self-end sm:self-auto">
                    <Button variant="outline" size="sm" onClick={openEditRoutine}><Edit3 /> Edit</Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label="Delete routine" className="hover:bg-destructive/8 hover:text-destructive"><Trash2 /></Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete “{selectedRoutine.name}”?</AlertDialogTitle>
                          <AlertDialogDescription>
                            The routine and its {selectedTasks.length} live task templates will be removed. Historical daily task records and their snapshots will not be changed.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Keep routine</AlertDialogCancel>
                          <AlertDialogAction destructive onClick={() => deleteRoutine(selectedRoutine.id)}>Delete routine</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-center">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-card px-2.5 py-1.5 shadow-sm"><CalendarDays className="size-3.5" />{routineSchedule(selectedRoutine)}</span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-card px-2.5 py-1.5 shadow-sm"><Clock3 className="size-3.5" />{formatDuration(plannedMinutes)} planned</span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-card px-2.5 py-1.5 shadow-sm"><Target className="size-3.5" />{selectedTasks.length} blocks</span>
                  </div>
                  {selectedRoutine.id !== defaultRoutineId && (
                    <Button variant="ghost" size="sm" onClick={() => setDefaultRoutine(selectedRoutine.id)}>Make default</Button>
                  )}
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3 py-2">
                    <span className="text-xs font-semibold">Active</span>
                    <Switch
                      checked={selectedRoutine.isActive}
                      onCheckedChange={(checked) => setRoutineActive(selectedRoutine.id, checked)}
                      aria-label={`${selectedRoutine.isActive ? "Deactivate" : "Activate"} ${selectedRoutine.name}`}
                    />
                  </div>
                </div>
              </CardHeader>

              <div className="flex items-center justify-between border-b border-border px-4 py-3 sm:px-5">
                <div>
                  <p className="text-sm font-semibold">Task sequence</p>
                  <p className="mt-0.5 text-[0.6875rem] text-muted-foreground">Use the arrows to change the order.</p>
                </div>
                <Button size="sm" onClick={openCreateTask}><Plus /> Add task</Button>
              </div>

              {selectedTasks.length ? (
                <div>
                  {selectedTasks.map((task, index) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      index={index}
                      total={selectedTasks.length}
                      onEdit={() => openEditTask(task)}
                      onDelete={() => deleteTask(task.id)}
                      onMove={(direction) => moveTask(task.id, direction)}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex min-h-72 flex-col items-center justify-center px-6 py-12 text-center">
                  <span className="grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground"><Flag className="size-5" /></span>
                  <h3 className="mt-4 text-sm font-semibold">Build the first block</h3>
                  <p className="mt-1.5 max-w-sm text-xs leading-5 text-muted-foreground">Add tasks in the order you want to encounter them. Times and recurrence can be adjusted independently.</p>
                  <Button className="mt-4" size="sm" onClick={openCreateTask}><Plus /> Add first task</Button>
                </div>
              )}
            </Card>
          ) : routines.length > 0 ? (
            <Skeleton className="h-[540px]" />
          ) : (
            <Card className="flex min-h-[520px] items-center justify-center">
              <div className="max-w-md p-8 text-center">
                <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"><Repeat2 className="size-6" /></span>
                <h2 className="mt-5 text-xl font-bold tracking-[-0.025em]">Create a routine that fits real life</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">Start from a template, adjust the sequence, and keep every setting on this device.</p>
                <Button className="mt-5" onClick={openCreateRoutine}><Plus /> Choose a template</Button>
              </div>
            </Card>
          )}
        </div>
      </div>

      {routineDialogOpen && (
        <RoutineFormDialog
          open
          onOpenChange={setRoutineDialogOpen}
          routine={editingRoutine}
          onCreate={createRoutine}
          onUpdate={updateRoutine}
          onSaved={setSelectedRoutineId}
        />
      )}

      {selectedRoutine && taskDialogOpen && (
        <TaskFormDialog
          open
          onOpenChange={setTaskDialogOpen}
          routine={selectedRoutine}
          task={editingTask}
          projects={projects}
          goals={goals}
          onCreate={createTask}
          onUpdate={updateTask}
        />
      )}
    </AppShell>
  );
}
