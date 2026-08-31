import { createId } from "@/lib/ids";
import type {
  DailyTaskInstance,
  Goal,
  ISODate,
  Project,
  Routine,
  RoutineTask,
  RoutineTaskSnapshot,
} from "@/types";

export interface TaskRelationshipContext {
  routine: Routine;
  project?: Project | null;
  goal?: Goal | null;
}

function assertRelationship(
  relationship: "routine" | "project" | "goal",
  expectedId: string | null,
  actualId: string | null,
) {
  if (expectedId !== actualId) {
    throw new Error(
      `Cannot snapshot task: ${relationship} relationship mismatch (expected ${expectedId ?? "none"}, received ${actualId ?? "none"}).`,
    );
  }
}

/** Copies every field needed to render and analyze a task after its template changes. */
export function createTaskSnapshot(
  task: RoutineTask,
  { routine, project = null, goal = null }: TaskRelationshipContext,
): RoutineTaskSnapshot {
  assertRelationship("routine", task.routineId, routine.id);
  assertRelationship("project", task.projectId, project?.id ?? null);
  assertRelationship("goal", task.goalId, goal?.id ?? null);

  return {
    routineId: routine.id,
    routineName: routine.name,
    sourceTaskUpdatedAt: task.updatedAt,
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
    projectId: project?.id ?? null,
    projectName: project?.name ?? null,
    goalId: goal?.id ?? null,
    goalTitle: goal?.title ?? null,
  };
}

interface CreateDailyTaskInstanceInput extends TaskRelationshipContext {
  task: RoutineTask;
  date: ISODate;
  now?: Date;
  id?: string;
  statusChangeId?: string;
}

/**
 * Generates a pending historical instance. Future template/entity edits cannot
 * affect its snapshot because every value is copied into a new object.
 */
export function createDailyTaskInstance({
  task,
  date,
  routine,
  project = null,
  goal = null,
  now = new Date(),
  id = createId("daily-task"),
  statusChangeId = createId("status"),
}: CreateDailyTaskInstanceInput): DailyTaskInstance {
  const timestamp = now.toISOString();

  return {
    id,
    taskId: task.id,
    date,
    status: "pending",
    startedAt: null,
    completedAt: null,
    scheduledStartOverride: null,
    scheduledEndOverride: null,
    actualDuration: 0,
    actualValue: null,
    progress: 0,
    skipReason: null,
    notes: "",
    rescheduledTo: null,
    rescheduledFromInstanceId: null,
    statusHistory: [
      {
        id: statusChangeId,
        fromStatus: null,
        toStatus: "pending",
        changedAt: timestamp,
        reason: "Daily task generated from routine template.",
      },
    ],
    snapshot: createTaskSnapshot(task, { routine, project, goal }),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}
