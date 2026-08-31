import { createDailyTaskInstance } from "@/lib/data-model";
import { createId } from "@/lib/ids";
import type {
  AppData,
  DailyPlan,
  DailyTaskInstance,
  ISODate,
  TaskStatus,
} from "@/types";
import { isTaskScheduledForDate, selectRoutineForDate } from "./recurrence";

interface DailyActionOptions {
  now?: Date;
  createId?: (prefix: string) => string;
}

function context(options: DailyActionOptions = {}) {
  return {
    now: options.now ?? new Date(),
    idFactory: options.createId ?? createId,
  };
}

function findInstance(data: AppData, instanceId: string) {
  const instance = data.dailyTaskInstances.find((candidate) => candidate.id === instanceId);
  if (!instance) throw new Error("Daily task not found.");
  return instance;
}

function activeSegmentStart(instance: DailyTaskInstance) {
  const latestStart = [...instance.statusHistory]
    .reverse()
    .find((change) => change.toStatus === "in_progress");
  return latestStart ? new Date(latestStart.changedAt) : null;
}

function settleActiveDuration(instance: DailyTaskInstance, now: Date) {
  if (instance.status !== "in_progress") return;
  const segmentStart = activeSegmentStart(instance);
  if (!segmentStart || Number.isNaN(segmentStart.getTime())) return;
  const elapsedMinutes = Math.max(0, (now.getTime() - segmentStart.getTime()) / 60_000);
  instance.actualDuration += elapsedMinutes;
}

function appendStatusEvent(
  instance: DailyTaskInstance,
  fromStatus: TaskStatus | null,
  toStatus: TaskStatus,
  changedAt: string,
  reason: string | null,
  idFactory: (prefix: string) => string,
) {
  instance.statusHistory.push({
    id: idFactory("status"),
    fromStatus,
    toStatus,
    changedAt,
    reason,
  });
}

export function materializeDailyPlanInData(
  data: AppData,
  date: ISODate,
  options: DailyActionOptions & { routineId?: string } = {},
) {
  const existing = data.dailyPlans.find((plan) => plan.date === date);
  if (existing) return { plan: existing, created: false };

  const routine = options.routineId
    ? data.routines.find((candidate) => candidate.id === options.routineId) ?? null
    : selectRoutineForDate(data, date);
  if (!routine) return { plan: null, created: false };

  const { now, idFactory } = context(options);
  const timestamp = now.toISOString();
  const projects = new Map(data.projects.map((project) => [project.id, project]));
  const goals = new Map(data.goals.map((goal) => [goal.id, goal]));
  const tasks = data.routineTasks
    .filter((task) => task.routineId === routine.id && isTaskScheduledForDate(task, date))
    .sort((a, b) => a.order - b.order);

  const instances = tasks.map((task) =>
    createDailyTaskInstance({
      task,
      routine,
      project: task.projectId ? projects.get(task.projectId) ?? null : null,
      goal: task.goalId ? goals.get(task.goalId) ?? null : null,
      date,
      now,
      id: idFactory("daily-task"),
      statusChangeId: idFactory("status"),
    }),
  );

  const routineVersion = data.routineVersions
    .filter(
      (version) =>
        version.routineId === routine.id &&
        version.activeFrom <= date &&
        (!version.activeTo || version.activeTo >= date),
    )
    .sort((left, right) => right.activeFrom.localeCompare(left.activeFrom))[0] ?? null;

  const plan: DailyPlan = {
    id: idFactory("daily-plan"),
    date,
    source: "routine",
    routineId: routine.id,
    routineName: routine.name,
    routineUpdatedAt: routine.updatedAt,
    routineVersionId: routineVersion?.id ?? null,
    routineVersionNumber: routineVersion?.versionNumber ?? null,
    routineVersionName: routineVersion?.name ?? null,
    generatedAt: timestamp,
    taskInstanceIds: instances.map((instance) => instance.id),
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  data.dailyTaskInstances.push(...instances);
  data.dailyPlans.push(plan);
  return { plan, created: true };
}

interface TransitionOptions extends DailyActionOptions {
  progress?: number;
  reason?: string | null;
}

export function transitionDailyTaskInData(
  data: AppData,
  instanceId: string,
  status: TaskStatus,
  options: TransitionOptions = {},
) {
  const instance = findInstance(data, instanceId);
  const { now, idFactory } = context(options);
  const timestamp = now.toISOString();

  if (instance.status === status) {
    if (options.progress !== undefined) instance.progress = options.progress;
    instance.updatedAt = timestamp;
    return instance;
  }

  const previousStatus = instance.status;
  settleActiveDuration(instance, now);
  instance.status = status;
  instance.updatedAt = timestamp;

  if (status === "in_progress") {
    instance.startedAt ??= timestamp;
    instance.completedAt = null;
  }
  if (status === "completed") {
    instance.startedAt ??= timestamp;
    instance.completedAt = timestamp;
    instance.progress = 100;
  } else if (status === "pending") {
    instance.completedAt = null;
    instance.progress = options.progress ?? 0;
  } else if (options.progress !== undefined) {
    instance.progress = options.progress;
  }

  appendStatusEvent(
    instance,
    previousStatus,
    status,
    timestamp,
    options.reason ?? null,
    idFactory,
  );
  if (
    data.focusTimer?.instanceId === instanceId &&
    status !== "in_progress" &&
    status !== "paused"
  ) {
    data.focusTimer = null;
  }
  return instance;
}

export function completeDailyTaskInData(
  data: AppData,
  instanceId: string,
  options: DailyActionOptions = {},
) {
  if (findInstance(data, instanceId).status === "rescheduled") {
    throw new Error("A rescheduled source task cannot be completed.");
  }
  const completed = transitionDailyTaskInData(data, instanceId, "completed", {
    ...options,
    reason: "Completed from task execution.",
  });
  if (data.focusTimer?.instanceId === instanceId) data.focusTimer = null;
  return completed;
}

export function startDailyTaskInData(
  data: AppData,
  instanceId: string,
  options: DailyActionOptions = {},
) {
  const target = findInstance(data, instanceId);
  if (target.status === "rescheduled") throw new Error("A rescheduled source task cannot be started.");
  if (target.status === "skipped") target.skipReason = null;

  for (const instance of data.dailyTaskInstances) {
    if (
      instance.id !== instanceId &&
      instance.status === "in_progress"
    ) {
      transitionDailyTaskInData(data, instance.id, "paused", {
        ...options,
        reason: "Paused when another task was started.",
      });
    }
  }
  return transitionDailyTaskInData(data, instanceId, "in_progress", {
    ...options,
    reason: target.status === "paused" ? "Resumed task execution." : "Started task execution.",
  });
}

export function pauseDailyTaskInData(
  data: AppData,
  instanceId: string,
  options: DailyActionOptions = {},
) {
  const instance = findInstance(data, instanceId);
  if (instance.status !== "in_progress") throw new Error("Only an active task can be paused.");
  return transitionDailyTaskInData(data, instanceId, "paused", {
    ...options,
    reason: "Paused task execution.",
  });
}

export function reopenDailyTaskInData(
  data: AppData,
  instanceId: string,
  options: DailyActionOptions = {},
) {
  const instance = findInstance(data, instanceId);
  instance.skipReason = null;
  instance.rescheduledTo = null;
  return transitionDailyTaskInData(data, instanceId, "pending", {
    ...options,
    progress: 0,
    reason: "Reopened task execution.",
  });
}

export interface SaveTaskProgressInput {
  progress: number;
  actualValue: number | null;
  actualDuration: number;
  notes: string;
}

export function saveTaskProgressInData(
  data: AppData,
  instanceId: string,
  input: SaveTaskProgressInput,
  options: DailyActionOptions = {},
) {
  if (!Number.isFinite(input.progress) || input.progress < 0 || input.progress > 100) {
    throw new Error("Progress must be between 0 and 100.");
  }
  if (!Number.isFinite(input.actualDuration) || input.actualDuration < 0) {
    throw new Error("Actual duration cannot be negative.");
  }
  if (input.actualValue !== null && (!Number.isFinite(input.actualValue) || input.actualValue < 0)) {
    throw new Error("Completed quantity cannot be negative.");
  }

  const instance = findInstance(data, instanceId);
  const timestamp = context(options).now.toISOString();
  instance.actualDuration = input.actualDuration;
  instance.actualValue = input.actualValue;
  instance.notes = input.notes.trim();
  instance.updatedAt = timestamp;

  if (input.progress >= 100) {
    return transitionDailyTaskInData(data, instanceId, "completed", options);
  }
  if (input.progress > 0) {
    return transitionDailyTaskInData(data, instanceId, "partially_completed", {
      ...options,
      progress: input.progress,
      reason: "Saved partial completion.",
    });
  }
  if (instance.status === "completed" || instance.status === "partially_completed") {
    return transitionDailyTaskInData(data, instanceId, "pending", {
      ...options,
      progress: 0,
      reason: "Progress reset.",
    });
  }

  instance.progress = 0;
  return instance;
}

export function saveTaskNotesInData(
  data: AppData,
  instanceId: string,
  notes: string,
  options: DailyActionOptions = {},
) {
  const instance = findInstance(data, instanceId);
  instance.notes = notes.trim();
  instance.updatedAt = context(options).now.toISOString();
  return instance;
}

export function skipDailyTaskInData(
  data: AppData,
  instanceId: string,
  reason: string,
  options: DailyActionOptions = {},
) {
  if (!reason.trim()) throw new Error("Add a reason before skipping this task.");
  const instance = findInstance(data, instanceId);
  instance.skipReason = reason.trim();
  return transitionDailyTaskInData(data, instanceId, "skipped", {
    ...options,
    reason: `Skipped: ${reason.trim()}`,
  });
}

export function missDailyTaskInData(
  data: AppData,
  instanceId: string,
  options: DailyActionOptions = {},
) {
  return transitionDailyTaskInData(data, instanceId, "missed", {
    ...options,
    reason: "Marked as missed.",
  });
}

export function postponeDailyTaskInData(
  data: AppData,
  instanceId: string,
  scheduledStart: string,
  scheduledEnd: string | null,
  options: DailyActionOptions = {},
) {
  if (!scheduledStart) throw new Error("Choose a new start time.");
  const instance = findInstance(data, instanceId);
  if (["completed", "rescheduled"].includes(instance.status)) {
    throw new Error("Completed or rescheduled tasks cannot be postponed.");
  }

  const { now, idFactory } = context(options);
  const timestamp = now.toISOString();
  const previousStart = instance.scheduledStartOverride ?? instance.snapshot.scheduledStart ?? "flexible";
  const previousStatus = instance.status;
  const nextStatus = previousStatus === "partially_completed" ? "partially_completed" : "pending";
  settleActiveDuration(instance, now);
  instance.scheduledStartOverride = scheduledStart;
  instance.scheduledEndOverride = scheduledEnd;
  instance.status = nextStatus;
  instance.completedAt = null;
  instance.updatedAt = timestamp;
  appendStatusEvent(
    instance,
    previousStatus,
    nextStatus,
    timestamp,
    `Postponed from ${previousStart} to ${scheduledStart}.`,
    idFactory,
  );
  if (data.focusTimer?.instanceId === instanceId) data.focusTimer = null;
  return instance;
}

export interface RescheduleTaskInput {
  date: ISODate;
  scheduledStart: string | null;
  scheduledEnd: string | null;
}

export function rescheduleDailyTaskInData(
  data: AppData,
  instanceId: string,
  input: RescheduleTaskInput,
  options: DailyActionOptions = {},
) {
  const original = findInstance(data, instanceId);
  if (input.date === original.date) throw new Error("Use postpone for a time change on the same day.");
  if (original.status === "rescheduled") throw new Error("This task has already been rescheduled.");

  const destinationPlan = data.dailyPlans.find((plan) => plan.date === input.date);
  if (destinationPlan) {
    const destinationIds = new Set(destinationPlan.taskInstanceIds);
    const duplicate = data.dailyTaskInstances.some(
      (instance) =>
        destinationIds.has(instance.id) &&
        instance.taskId === original.taskId &&
        instance.status !== "rescheduled",
    );
    if (duplicate) throw new Error("This task already exists on the selected date.");
  }

  const { now, idFactory } = context(options);
  const timestamp = now.toISOString();
  original.rescheduledTo = input.date;
  transitionDailyTaskInData(data, original.id, "rescheduled", {
    ...options,
    reason: `Rescheduled to ${input.date}.`,
  });

  const replacement: DailyTaskInstance = {
    id: idFactory("daily-task"),
    taskId: original.taskId,
    date: input.date,
    status: "pending",
    startedAt: null,
    completedAt: null,
    scheduledStartOverride: input.scheduledStart,
    scheduledEndOverride: input.scheduledEnd,
    actualDuration: 0,
    actualValue: null,
    progress: 0,
    skipReason: null,
    notes: original.notes,
    rescheduledTo: null,
    rescheduledFromInstanceId: original.id,
    statusHistory: [
      {
        id: idFactory("status"),
        fromStatus: null,
        toStatus: "pending",
        changedAt: timestamp,
        reason: `Created by rescheduling from ${original.date}.`,
      },
    ],
    snapshot: structuredClone(original.snapshot),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  data.dailyTaskInstances.push(replacement);

  if (destinationPlan) {
    destinationPlan.taskInstanceIds.push(replacement.id);
    destinationPlan.updatedAt = timestamp;
    if (
      destinationPlan.source === "routine" &&
      destinationPlan.routineId !== replacement.snapshot.routineId
    ) {
      destinationPlan.source = "mixed";
      destinationPlan.routineId = null;
      destinationPlan.routineName = "Mixed routines";
      destinationPlan.routineUpdatedAt = null;
    }
  } else {
    data.dailyPlans.push({
      id: idFactory("daily-plan"),
      date: input.date,
      source: "manual",
      routineId: null,
      routineName: null,
      routineUpdatedAt: null,
      routineVersionId: null,
      routineVersionNumber: null,
      routineVersionName: null,
      generatedAt: timestamp,
      taskInstanceIds: [replacement.id],
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }

  return { original, replacement };
}
