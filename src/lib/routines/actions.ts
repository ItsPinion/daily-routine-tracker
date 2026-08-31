import { toLocalDateKey } from "@/lib/dates";
import { createId } from "@/lib/ids";
import type {
  AppData,
  RecurrenceRule,
  Routine,
  RoutineDayType,
  RoutineTask,
  TaskPriority,
  TaskType,
} from "@/types";
import { getRoutineTemplate, type RoutineTemplateId } from "./templates";

export interface RoutineInput {
  name: string;
  description: string;
  dayType: RoutineDayType;
  customDays: number[];
  isActive: boolean;
  color: string;
}

export interface CreateRoutineInput extends RoutineInput {
  templateId: RoutineTemplateId;
}

export interface RoutineTaskInput {
  title: string;
  description: string;
  category: string;
  priority: TaskPriority;
  type: TaskType;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  estimatedDuration: number | null;
  targetValue: number | null;
  targetUnit: string | null;
  isRecurring: boolean;
  recurrence: RecurrenceRule | null;
  projectId: string | null;
  goalId: string | null;
}

interface ActionOptions {
  now?: Date;
  createId?: (prefix: string) => string;
}

function actionContext(options: ActionOptions = {}) {
  return {
    now: options.now ?? new Date(),
    idFactory: options.createId ?? createId,
  };
}

function daysForRoutine(dayType: RoutineDayType, customDays: number[]) {
  if (dayType === "weekday") return [1, 2, 3, 4, 5];
  if (dayType === "weekend") return [0, 6];
  if (dayType === "custom") return [...customDays];
  return [];
}

export function createDefaultRecurrence(
  dayType: RoutineDayType,
  customDays: number[],
  startDate: string,
): RecurrenceRule {
  return {
    frequency: dayType === "any" ? "daily" : "weekly",
    interval: 1,
    daysOfWeek: daysForRoutine(dayType, customDays),
    startDate,
    endDate: null,
  };
}

export function createRoutineInData(
  data: AppData,
  input: CreateRoutineInput,
  options: ActionOptions = {},
) {
  const { now, idFactory } = actionContext(options);
  const timestamp = now.toISOString();
  const routineId = idFactory("routine");
  const template = getRoutineTemplate(input.templateId);
  const routine: Routine = {
    id: routineId,
    name: input.name.trim(),
    description: input.description.trim(),
    dayType: input.dayType,
    customDays: [...input.customDays].sort((a, b) => a - b),
    isActive: input.isActive,
    color: input.color,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  const recurrence = createDefaultRecurrence(input.dayType, input.customDays, toLocalDateKey(now));
  const tasks: RoutineTask[] = template.tasks.map((templateTask, order) => ({
    id: idFactory("task"),
    routineId,
    ...structuredClone(templateTask),
    order,
    isRecurring: true,
    recurrence: structuredClone(recurrence),
    projectId: null,
    goalId: null,
    createdAt: timestamp,
    updatedAt: timestamp,
  }));

  data.routines.push(routine);
  data.routineTasks.push(...tasks);
  if (!data.settings.defaultRoutineId) data.settings.defaultRoutineId = routine.id;

  return { routine, tasks };
}

export function updateRoutineInData(
  data: AppData,
  routineId: string,
  input: RoutineInput,
  options: ActionOptions = {},
) {
  const routine = data.routines.find((candidate) => candidate.id === routineId);
  if (!routine) throw new Error("Routine not found.");

  routine.name = input.name.trim();
  routine.description = input.description.trim();
  routine.dayType = input.dayType;
  routine.customDays = [...input.customDays].sort((a, b) => a - b);
  routine.isActive = input.isActive;
  routine.color = input.color;
  routine.updatedAt = actionContext(options).now.toISOString();
  return routine;
}

export function deleteRoutineInData(data: AppData, routineId: string) {
  const exists = data.routines.some((routine) => routine.id === routineId);
  if (!exists) return false;

  data.routines = data.routines.filter((routine) => routine.id !== routineId);
  data.routineTasks = data.routineTasks.filter((task) => task.routineId !== routineId);

  if (data.settings.defaultRoutineId === routineId) {
    data.settings.defaultRoutineId =
      data.routines.find((routine) => routine.isActive)?.id ?? data.routines[0]?.id ?? null;
  }
  return true;
}

export function setRoutineActiveInData(
  data: AppData,
  routineId: string,
  isActive: boolean,
  options: ActionOptions = {},
) {
  const routine = data.routines.find((candidate) => candidate.id === routineId);
  if (!routine) throw new Error("Routine not found.");
  routine.isActive = isActive;
  routine.updatedAt = actionContext(options).now.toISOString();
  return routine;
}

export function setDefaultRoutineInData(data: AppData, routineId: string) {
  if (!data.routines.some((routine) => routine.id === routineId)) throw new Error("Routine not found.");
  data.settings.defaultRoutineId = routineId;
}

export function createRoutineTaskInData(
  data: AppData,
  routineId: string,
  input: RoutineTaskInput,
  options: ActionOptions = {},
) {
  if (!data.routines.some((routine) => routine.id === routineId)) throw new Error("Routine not found.");
  const { now, idFactory } = actionContext(options);
  const timestamp = now.toISOString();
  const routineTasks = data.routineTasks.filter((task) => task.routineId === routineId);
  const task: RoutineTask = {
    id: idFactory("task"),
    routineId,
    ...structuredClone(input),
    order: routineTasks.length ? Math.max(...routineTasks.map((item) => item.order)) + 1 : 0,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  data.routineTasks.push(task);
  return task;
}

export function updateRoutineTaskInData(
  data: AppData,
  taskId: string,
  input: RoutineTaskInput,
  options: ActionOptions = {},
) {
  const task = data.routineTasks.find((candidate) => candidate.id === taskId);
  if (!task) throw new Error("Routine task not found.");
  Object.assign(task, structuredClone(input), { updatedAt: actionContext(options).now.toISOString() });
  return task;
}

function normalizeTaskOrder(data: AppData, routineId: string) {
  data.routineTasks
    .filter((task) => task.routineId === routineId)
    .sort((a, b) => a.order - b.order)
    .forEach((task, order) => {
      task.order = order;
    });
}

export function deleteRoutineTaskInData(data: AppData, taskId: string) {
  const task = data.routineTasks.find((candidate) => candidate.id === taskId);
  if (!task) return false;
  data.routineTasks = data.routineTasks.filter((candidate) => candidate.id !== taskId);
  normalizeTaskOrder(data, task.routineId);
  return true;
}

export function moveRoutineTaskInData(
  data: AppData,
  taskId: string,
  direction: "up" | "down",
  options: ActionOptions = {},
) {
  const task = data.routineTasks.find((candidate) => candidate.id === taskId);
  if (!task) throw new Error("Routine task not found.");
  const tasks = data.routineTasks
    .filter((candidate) => candidate.routineId === task.routineId)
    .sort((a, b) => a.order - b.order);
  const currentIndex = tasks.findIndex((candidate) => candidate.id === taskId);
  const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
  if (targetIndex < 0 || targetIndex >= tasks.length) return false;

  const timestamp = actionContext(options).now.toISOString();
  const target = tasks[targetIndex];
  [task.order, target.order] = [target.order, task.order];
  task.updatedAt = timestamp;
  target.updatedAt = timestamp;
  normalizeTaskOrder(data, task.routineId);
  return true;
}
