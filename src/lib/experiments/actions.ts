import { addDaysToDateKey } from "@/lib/dates";
import { createId } from "@/lib/ids";
import type {
  AppData,
  Routine,
  RoutineTask,
  RoutineVersion,
  RoutineVersionTaskSnapshot,
} from "@/types";

export interface RoutineVersionInput {
  name: string;
  notes: string;
  activeFrom: string;
}

interface VersionActionOptions {
  now?: Date;
  createId?: (prefix: string) => string;
}

function snapshotTask(task: RoutineTask): RoutineVersionTaskSnapshot {
  return {
    sourceTaskId: task.id,
    title: task.title,
    description: task.description,
    category: task.category,
    priority: task.priority,
    type: task.type,
    scheduledStart: task.scheduledStart,
    scheduledEnd: task.scheduledEnd,
    estimatedDuration: task.estimatedDuration,
    targetValue: task.targetValue,
    targetUnit: task.targetUnit,
    order: task.order,
    isRecurring: task.isRecurring,
    recurrence: structuredClone(task.recurrence),
    projectId: task.projectId,
    goalId: task.goalId,
  };
}

function snapshotRoutine(routine: Routine) {
  return {
    name: routine.name,
    description: routine.description,
    dayType: routine.dayType,
    customDays: [...routine.customDays],
    color: routine.color,
  };
}

export function findRoutineVersionForDate(
  data: AppData,
  routineId: string,
  date: string,
) {
  return data.routineVersions
    .filter(
      (version) =>
        version.routineId === routineId &&
        version.activeFrom <= date &&
        (!version.activeTo || version.activeTo >= date),
    )
    .sort((left, right) => right.activeFrom.localeCompare(left.activeFrom))[0] ?? null;
}

export function assignRoutineVersionsToPlansInData(
  data: AppData,
  routineId: string,
) {
  for (const plan of data.dailyPlans) {
    if (plan.routineId !== routineId) continue;
    const version = findRoutineVersionForDate(data, routineId, plan.date);
    plan.routineVersionId = version?.id ?? null;
    plan.routineVersionNumber = version?.versionNumber ?? null;
    plan.routineVersionName = version?.name ?? null;
  }
}

export function createRoutineVersionInData(
  data: AppData,
  routineId: string,
  input: RoutineVersionInput,
  options: VersionActionOptions = {},
) {
  const routine = data.routines.find((candidate) => candidate.id === routineId);
  if (!routine) throw new Error("Routine not found.");
  if (!input.name.trim()) throw new Error("Give this version a name.");
  if (!input.activeFrom) throw new Error("Choose the version start date.");

  const existing = data.routineVersions
    .filter((version) => version.routineId === routineId)
    .sort((left, right) => left.activeFrom.localeCompare(right.activeFrom));
  const latest = existing.at(-1);
  if (latest && input.activeFrom <= latest.activeFrom) {
    throw new Error(`The next version must start after ${latest.activeFrom}.`);
  }

  const now = options.now ?? new Date();
  const idFactory = options.createId ?? createId;
  const timestamp = now.toISOString();
  if (latest) {
    latest.activeTo = addDaysToDateKey(input.activeFrom, -1);
    latest.updatedAt = timestamp;
  }
  const version: RoutineVersion = {
    id: idFactory("routine-version"),
    routineId,
    versionNumber: Math.max(0, ...existing.map((item) => item.versionNumber)) + 1,
    name: input.name.trim(),
    notes: input.notes.trim(),
    activeFrom: input.activeFrom,
    activeTo: null,
    routineSnapshot: snapshotRoutine(routine),
    taskSnapshots: data.routineTasks
      .filter((task) => task.routineId === routineId)
      .sort((left, right) => left.order - right.order)
      .map(snapshotTask),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  data.routineVersions.push(version);
  assignRoutineVersionsToPlansInData(data, routineId);
  return version;
}

export function updateRoutineVersionInData(
  data: AppData,
  versionId: string,
  input: Pick<RoutineVersionInput, "name" | "notes">,
  options: VersionActionOptions = {},
) {
  const version = data.routineVersions.find((candidate) => candidate.id === versionId);
  if (!version) throw new Error("Routine version not found.");
  if (!input.name.trim()) throw new Error("Give this version a name.");
  version.name = input.name.trim();
  version.notes = input.notes.trim();
  version.updatedAt = (options.now ?? new Date()).toISOString();
  assignRoutineVersionsToPlansInData(data, version.routineId);
  return version;
}

export function deleteLatestRoutineVersionInData(
  data: AppData,
  versionId: string,
  options: VersionActionOptions = {},
) {
  const version = data.routineVersions.find((candidate) => candidate.id === versionId);
  if (!version) return false;
  const versions = data.routineVersions
    .filter((candidate) => candidate.routineId === version.routineId)
    .sort((left, right) => left.activeFrom.localeCompare(right.activeFrom));
  if (versions.at(-1)?.id !== versionId) {
    throw new Error("Only the latest routine version can be removed.");
  }
  data.routineVersions = data.routineVersions.filter((candidate) => candidate.id !== versionId);
  const previous = versions.at(-2);
  if (previous) {
    previous.activeTo = null;
    previous.updatedAt = (options.now ?? new Date()).toISOString();
  }
  assignRoutineVersionsToPlansInData(data, version.routineId);
  return true;
}
