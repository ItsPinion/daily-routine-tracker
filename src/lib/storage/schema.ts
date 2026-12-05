import { z } from "zod";
import { APPLICATION_ID, CURRENT_SCHEMA_VERSION } from "./constants";
import type {
  AppData,
  AppMeta,
  AppSettings,
  DailyLog,
  DailyPlan,
  DailyScoreBreakdown,
  DailyScoreComponent,
  DailyTaskInstance,
  FocusTimer,
  Goal,
  NotificationPreferences,
  Project,
  RecurrenceRule,
  Routine,
  RoutineTask,
  RoutineTaskSnapshot,
  RoutineVersion,
  RoutineVersionRoutineSnapshot,
  RoutineVersionTaskSnapshot,
  TaskStatusChange,
} from "@/types";

const idSchema = z.string().trim().min(1).max(160);
const dateTimeSchema = z.string().datetime({ offset: true });
function isValidCalendarDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected an ISO calendar date (YYYY-MM-DD).")
  .refine(isValidCalendarDate, "Invalid calendar date.");
const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Expected a 24-hour time (HH:mm).");
const nullableTimeSchema = timeSchema.nullable();
const colorSchema = z.string().trim().min(1).max(32);
const nonNegativeNumberSchema = z.number().finite().nonnegative();
const nullableNonNegativeNumberSchema = nonNegativeNumberSchema.nullable();
const dayOfWeekSchema = z.number().int().min(0).max(6);
const taskStatusSchema = z.enum([
  "pending",
  "in_progress",
  "paused",
  "completed",
  "partially_completed",
  "skipped",
  "missed",
  "rescheduled",
]);

const timestampFields = {
  createdAt: dateTimeSchema,
  updatedAt: dateTimeSchema,
};

export const recurrenceRuleSchema: z.ZodType<RecurrenceRule> = z
  .object({
    frequency: z.enum(["daily", "weekly", "custom"]),
    interval: z.number().int().positive(),
    daysOfWeek: z.array(dayOfWeekSchema).max(7),
    startDate: dateSchema,
    endDate: dateSchema.nullable(),
  })
  .strict()
  .superRefine((rule, context) => {
    if ((rule.frequency === "weekly" || rule.frequency === "custom") && rule.daysOfWeek.length === 0) {
      context.addIssue({
        code: "custom",
        message: "Weekly and custom recurrence rules require at least one day.",
        path: ["daysOfWeek"],
      });
    }
    if (new Set(rule.daysOfWeek).size !== rule.daysOfWeek.length) {
      context.addIssue({
        code: "custom",
        message: "Recurrence days must be unique.",
        path: ["daysOfWeek"],
      });
    }
  });

export const routineSchema: z.ZodType<Routine> = z
  .object({
    id: idSchema,
    name: z.string().trim().min(1).max(120),
    description: z.string().max(2000),
    dayType: z.enum(["any", "weekday", "weekend", "custom"]),
    customDays: z.array(dayOfWeekSchema).max(7),
    isActive: z.boolean(),
    color: colorSchema,
    ...timestampFields,
  })
  .strict()
  .superRefine((routine, context) => {
    if (routine.dayType === "custom" && routine.customDays.length === 0) {
      context.addIssue({
        code: "custom",
        message: "Custom routines require at least one day.",
        path: ["customDays"],
      });
    }
    if (new Set(routine.customDays).size !== routine.customDays.length) {
      context.addIssue({
        code: "custom",
        message: "Custom routine days must be unique.",
        path: ["customDays"],
      });
    }
  });

export const routineTaskSchema: z.ZodType<RoutineTask> = z
  .object({
    id: idSchema,
    routineId: idSchema,
    title: z.string().trim().min(1).max(180),
    description: z.string().max(4000),
    category: z.string().trim().min(1).max(80),
    priority: z.enum(["low", "medium", "high", "critical"]),
    type: z.enum(["time_block", "duration", "quantity", "checklist"]),
    scheduledStart: nullableTimeSchema,
    scheduledEnd: nullableTimeSchema,
    estimatedDuration: nullableNonNegativeNumberSchema,
    targetValue: nullableNonNegativeNumberSchema,
    targetUnit: z.string().trim().max(40).nullable(),
    order: z.number().int().nonnegative(),
    isRecurring: z.boolean(),
    recurrence: recurrenceRuleSchema.nullable(),
    projectId: idSchema.nullable(),
    goalId: idSchema.nullable(),
    ...timestampFields,
  })
  .strict()
  .superRefine((task, context) => {
    if (task.isRecurring !== (task.recurrence !== null)) {
      context.addIssue({
        code: "custom",
        message: "Recurring tasks must include a recurrence rule and non-recurring tasks must not include one.",
        path: ["recurrence"],
      });
    }
    if (task.type === "quantity" && (!(task.targetValue && task.targetValue > 0) || !task.targetUnit)) {
      context.addIssue({
        code: "custom",
        message: "Quantity tasks require a positive target value and target unit.",
        path: ["targetValue"],
      });
    }
    if (task.recurrence?.endDate && task.recurrence.endDate < task.recurrence.startDate) {
      context.addIssue({
        code: "custom",
        message: "Recurrence end date cannot be before its start date.",
        path: ["recurrence", "endDate"],
      });
    }
  });

export const routineVersionRoutineSnapshotSchema: z.ZodType<RoutineVersionRoutineSnapshot> = z
  .object({
    name: z.string().trim().min(1).max(120),
    description: z.string().max(2000),
    dayType: z.enum(["any", "weekday", "weekend", "custom"]),
    customDays: z.array(dayOfWeekSchema).max(7),
    color: colorSchema,
  })
  .strict();

export const routineVersionTaskSnapshotSchema: z.ZodType<RoutineVersionTaskSnapshot> = z
  .object({
    sourceTaskId: idSchema,
    title: z.string().trim().min(1).max(180),
    description: z.string().max(4000),
    category: z.string().trim().min(1).max(80),
    priority: z.enum(["low", "medium", "high", "critical"]),
    type: z.enum(["time_block", "duration", "quantity", "checklist"]),
    scheduledStart: nullableTimeSchema,
    scheduledEnd: nullableTimeSchema,
    estimatedDuration: nullableNonNegativeNumberSchema,
    targetValue: nullableNonNegativeNumberSchema,
    targetUnit: z.string().trim().max(40).nullable(),
    order: z.number().int().nonnegative(),
    isRecurring: z.boolean(),
    recurrence: recurrenceRuleSchema.nullable(),
    projectId: idSchema.nullable(),
    goalId: idSchema.nullable(),
  })
  .strict();

export const routineVersionSchema: z.ZodType<RoutineVersion> = z
  .object({
    id: idSchema,
    routineId: idSchema,
    versionNumber: z.number().int().positive(),
    name: z.string().trim().min(1).max(120),
    notes: z.string().max(4000),
    activeFrom: dateSchema,
    activeTo: dateSchema.nullable(),
    routineSnapshot: routineVersionRoutineSnapshotSchema,
    taskSnapshots: z.array(routineVersionTaskSnapshotSchema),
    ...timestampFields,
  })
  .strict()
  .superRefine((version, context) => {
    if (version.activeTo && version.activeTo < version.activeFrom) {
      context.addIssue({
        code: "custom",
        message: "Routine version end date cannot be before its start date.",
        path: ["activeTo"],
      });
    }
    const taskIds = new Set<string>();
    version.taskSnapshots.forEach((task, index) => {
      if (taskIds.has(task.sourceTaskId)) {
        context.addIssue({
          code: "custom",
          message: "Routine version task source IDs must be unique.",
          path: ["taskSnapshots", index, "sourceTaskId"],
        });
      }
      taskIds.add(task.sourceTaskId);
    });
  });

export const routineTaskSnapshotSchema: z.ZodType<RoutineTaskSnapshot> = z
  .object({
    routineId: idSchema,
    routineName: z.string().trim().min(1).max(120),
    sourceTaskUpdatedAt: dateTimeSchema,
    title: z.string().trim().min(1).max(180),
    description: z.string().max(4000),
    category: z.string().trim().min(1).max(80),
    priority: z.enum(["low", "medium", "high", "critical"]),
    type: z.enum(["time_block", "duration", "quantity", "checklist"]),
    scheduledStart: nullableTimeSchema,
    scheduledEnd: nullableTimeSchema,
    estimatedDuration: nullableNonNegativeNumberSchema,
    targetValue: nullableNonNegativeNumberSchema,
    targetUnit: z.string().trim().max(40).nullable(),
    order: z.number().int().nonnegative(),
    projectId: idSchema.nullable(),
    projectName: z.string().trim().min(1).max(140).nullable(),
    goalId: idSchema.nullable(),
    goalTitle: z.string().trim().min(1).max(180).nullable(),
  })
  .strict();

export const dailyPlanSchema: z.ZodType<DailyPlan> = z
  .object({
    id: idSchema,
    date: dateSchema,
    source: z.enum(["routine", "mixed", "manual"]),
    routineId: idSchema.nullable(),
    routineName: z.string().trim().min(1).max(120).nullable(),
    routineUpdatedAt: dateTimeSchema.nullable(),
    routineVersionId: idSchema.nullable(),
    routineVersionNumber: z.number().int().positive().nullable(),
    routineVersionName: z.string().trim().min(1).max(120).nullable(),
    generatedAt: dateTimeSchema,
    taskInstanceIds: z.array(idSchema),
    ...timestampFields,
  })
  .strict()
  .superRefine((plan, context) => {
    if (
      plan.source === "routine" &&
      (!plan.routineId || !plan.routineName || !plan.routineUpdatedAt)
    ) {
      context.addIssue({
        code: "custom",
        message: "Routine-based daily plans require a complete routine snapshot reference.",
        path: ["routineId"],
      });
    }
    const versionFields = [
      plan.routineVersionId,
      plan.routineVersionNumber,
      plan.routineVersionName,
    ];
    const populatedVersionFields = versionFields.filter((value) => value !== null).length;
    if (populatedVersionFields !== 0 && populatedVersionFields !== versionFields.length) {
      context.addIssue({
        code: "custom",
        message: "Routine version plan references must be entirely populated or entirely null.",
        path: ["routineVersionId"],
      });
    }
    if (new Set(plan.taskInstanceIds).size !== plan.taskInstanceIds.length) {
      context.addIssue({
        code: "custom",
        message: "Daily plan task instance IDs must be unique.",
        path: ["taskInstanceIds"],
      });
    }
  });

export const taskStatusChangeSchema: z.ZodType<TaskStatusChange> = z
  .object({
    id: idSchema,
    fromStatus: taskStatusSchema.nullable(),
    toStatus: taskStatusSchema,
    changedAt: dateTimeSchema,
    reason: z.string().max(1000).nullable(),
  })
  .strict();

export const dailyTaskInstanceSchema: z.ZodType<DailyTaskInstance> = z
  .object({
    id: idSchema,
    taskId: idSchema,
    date: dateSchema,
    status: taskStatusSchema,
    startedAt: dateTimeSchema.nullable(),
    completedAt: dateTimeSchema.nullable(),
    scheduledStartOverride: nullableTimeSchema,
    scheduledEndOverride: nullableTimeSchema,
    actualDuration: nonNegativeNumberSchema,
    actualValue: nullableNonNegativeNumberSchema,
    progress: z.number().finite().min(0).max(100),
    skipReason: z.string().max(1000).nullable(),
    notes: z.string().max(6000),
    rescheduledTo: dateSchema.nullable(),
    rescheduledFromInstanceId: idSchema.nullable(),
    statusHistory: z.array(taskStatusChangeSchema),
    snapshot: routineTaskSnapshotSchema,
    ...timestampFields,
  })
  .strict()
  .superRefine((instance, context) => {
    const latestStatus = instance.statusHistory.at(-1)?.toStatus;
    if (!latestStatus || latestStatus !== instance.status) {
      context.addIssue({
        code: "custom",
        message: "Status history must end with the instance's current status.",
        path: ["statusHistory"],
      });
    }
    if (instance.status === "completed" && instance.progress !== 100) {
      context.addIssue({
        code: "custom",
        message: "Completed tasks must have 100% progress.",
        path: ["progress"],
      });
    }
    if (
      instance.status === "partially_completed" &&
      (instance.progress <= 0 || instance.progress >= 100)
    ) {
      context.addIssue({
        code: "custom",
        message: "Partially completed tasks must have progress between 0 and 100.",
        path: ["progress"],
      });
    }
    if (instance.status === "rescheduled" && !instance.rescheduledTo) {
      context.addIssue({
        code: "custom",
        message: "Rescheduled tasks must identify the new date.",
        path: ["rescheduledTo"],
      });
    }
    if (instance.status === "skipped" && !instance.skipReason?.trim()) {
      context.addIssue({
        code: "custom",
        message: "Skipped tasks require a reason.",
        path: ["skipReason"],
      });
    }
    if (instance.status === "in_progress" && !instance.startedAt) {
      context.addIssue({
        code: "custom",
        message: "In-progress tasks require a start timestamp.",
        path: ["startedAt"],
      });
    }
    if (instance.status === "completed" && !instance.completedAt) {
      context.addIssue({
        code: "custom",
        message: "Completed tasks require a completion timestamp.",
        path: ["completedAt"],
      });
    }
  });

export const focusTimerSchema: z.ZodType<FocusTimer> = z
  .object({
    id: idSchema,
    instanceId: idSchema,
    status: z.enum(["running", "paused"]),
    accumulatedSeconds: z.number().finite().nonnegative(),
    segmentStartedAt: dateTimeSchema.nullable(),
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
  })
  .strict()
  .superRefine((timer, context) => {
    if (timer.status === "running" && !timer.segmentStartedAt) {
      context.addIssue({
        code: "custom",
        message: "A running focus timer requires a segment start timestamp.",
        path: ["segmentStartedAt"],
      });
    }
    if (timer.status === "paused" && timer.segmentStartedAt !== null) {
      context.addIssue({
        code: "custom",
        message: "A paused focus timer cannot have a running segment timestamp.",
        path: ["segmentStartedAt"],
      });
    }
  });

export const dailyScoreComponentSchema: z.ZodType<DailyScoreComponent> = z
  .object({
    key: z.string().trim().min(1).max(80),
    label: z.string().trim().min(1).max(120),
    score: z.number().finite().min(0).max(100),
    weight: z.number().finite().min(0).max(1),
    explanation: z.string().max(1000),
  })
  .strict();

export const dailyScoreBreakdownSchema: z.ZodType<DailyScoreBreakdown> = z
  .object({
    algorithmVersion: z.number().int().positive(),
    calculatedAt: dateTimeSchema,
    total: z.number().finite().min(0).max(100),
    components: z.array(dailyScoreComponentSchema),
  })
  .strict()
  .superRefine((breakdown, context) => {
    const totalWeight = breakdown.components.reduce((sum, component) => sum + component.weight, 0);
    if (breakdown.components.length > 0 && Math.abs(totalWeight - 1) > 0.001) {
      context.addIssue({
        code: "custom",
        message: "Daily score component weights must add up to 1.",
        path: ["components"],
      });
    }
  });

export const dailyLogSchema: z.ZodType<DailyLog> = z
  .object({
    id: idSchema,
    date: dateSchema,
    energy: z.number().int().min(1).max(5).nullable(),
    focus: z.number().int().min(1).max(5).nullable(),
    stress: z.number().int().min(1).max(5).nullable(),
    notes: z.string().max(10000),
    dailyScore: z.number().finite().min(0).max(100).nullable(),
    scoreBreakdown: dailyScoreBreakdownSchema.nullable(),
    ...timestampFields,
  })
  .strict()
  .superRefine((log, context) => {
    if (log.scoreBreakdown && log.dailyScore !== log.scoreBreakdown.total) {
      context.addIssue({
        code: "custom",
        message: "Daily score must match the persisted score breakdown total.",
        path: ["dailyScore"],
      });
    }
    if (!log.scoreBreakdown && log.dailyScore !== null) {
      context.addIssue({
        code: "custom",
        message: "A daily score requires its transparent score breakdown.",
        path: ["scoreBreakdown"],
      });
    }
  });

export const projectSchema: z.ZodType<Project> = z
  .object({
    id: idSchema,
    name: z.string().trim().min(1).max(140),
    description: z.string().max(4000),
    category: z.string().trim().min(1).max(80),
    status: z.enum(["active", "on_hold", "completed", "archived"]),
    progressMode: z.enum(["manual", "task_completion"]),
    manualProgress: z.number().finite().min(0).max(100),
    progress: z.number().finite().min(0).max(100),
    color: colorSchema,
    ...timestampFields,
  })
  .strict();

export const goalSchema: z.ZodType<Goal> = z
  .object({
    id: idSchema,
    title: z.string().trim().min(1).max(180),
    description: z.string().max(4000),
    targetValue: z.number().finite().positive(),
    currentValue: nonNegativeNumberSchema,
    manualValue: nonNegativeNumberSchema,
    progressMode: z.enum(["manual", "linked_tasks", "combined"]),
    unit: z.string().trim().min(1).max(40),
    deadline: dateSchema.nullable(),
    status: z.enum(["not_started", "in_progress", "completed", "paused"]),
    projectId: idSchema.nullable(),
    ...timestampFields,
  })
  .strict();

export const notificationPreferencesSchema: z.ZodType<NotificationPreferences> = z
  .object({
    taskReminders: z.boolean(),
    routineReminders: z.boolean(),
    dailyPlanning: z.boolean(),
    weeklyReview: z.boolean(),
    dailyPlanningTime: timeSchema,
    weeklyReviewDay: dayOfWeekSchema,
    weeklyReviewTime: timeSchema,
  })
  .strict();

export const appSettingsSchema: z.ZodType<AppSettings> = z
  .object({
    theme: z.enum(["light", "dark", "system"]),
    defaultRoutineId: idSchema.nullable(),
    weekStartsOn: z.union([z.literal(0), z.literal(1)]),
    timeFormat: z.enum(["12h", "24h"]),
    notifications: notificationPreferencesSchema,
  })
  .strict();

export const appMetaSchema: z.ZodType<AppMeta> = z
  .object({
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
    lastExportedAt: dateTimeSchema.nullable(),
  })
  .strict();

export const appDataSchema: z.ZodType<AppData> = z
  .object({
    schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
    meta: appMetaSchema,
    routines: z.array(routineSchema),
    routineTasks: z.array(routineTaskSchema),
    routineVersions: z.array(routineVersionSchema),
    dailyPlans: z.array(dailyPlanSchema),
    dailyTaskInstances: z.array(dailyTaskInstanceSchema),
    dailyLogs: z.array(dailyLogSchema),
    focusTimer: focusTimerSchema.nullable(),
    projects: z.array(projectSchema),
    goals: z.array(goalSchema),
    settings: appSettingsSchema,
  })
  .strict()
  .superRefine((data, context) => {
    const collections = [
      "routines",
      "routineTasks",
      "routineVersions",
      "dailyPlans",
      "dailyTaskInstances",
      "dailyLogs",
      "projects",
      "goals",
    ] as const;

    for (const collection of collections) {
      const seenIds = new Set<string>();
      data[collection].forEach((entity, index) => {
        if (seenIds.has(entity.id)) {
          context.addIssue({
            code: "custom",
            message: `Duplicate stable ID '${entity.id}' in ${collection}.`,
            path: [collection, index, "id"],
          });
        }
        seenIds.add(entity.id);
      });
    }

    const routineIds = new Set(data.routines.map((routine) => routine.id));
    const routineVersionsById = new Map(
      data.routineVersions.map((version) => [version.id, version]),
    );
    const projectIds = new Set(data.projects.map((project) => project.id));
    const goalIds = new Set(data.goals.map((goal) => goal.id));
    const instanceIds = new Set(data.dailyTaskInstances.map((instance) => instance.id));
    const instancesById = new Map(
      data.dailyTaskInstances.map((instance) => [instance.id, instance]),
    );
    const referencedInstanceIds = new Set<string>();
    const dailyPlanDates = new Set<string>();

    data.dailyPlans.forEach((plan, index) => {
      if (dailyPlanDates.has(plan.date)) {
        context.addIssue({
          code: "custom",
          message: `Only one daily plan is allowed for ${plan.date}.`,
          path: ["dailyPlans", index, "date"],
        });
      }
      dailyPlanDates.add(plan.date);

      if (plan.routineVersionId) {
        const version = routineVersionsById.get(plan.routineVersionId);
        if (!version) {
          context.addIssue({
            code: "custom",
            message: "Daily plan references a missing routine version.",
            path: ["dailyPlans", index, "routineVersionId"],
          });
        } else if (
          version.versionNumber !== plan.routineVersionNumber ||
          version.name !== plan.routineVersionName
        ) {
          context.addIssue({
            code: "custom",
            message: "Daily plan routine version labels must match the referenced version.",
            path: ["dailyPlans", index, "routineVersionId"],
          });
        }
      }

      plan.taskInstanceIds.forEach((instanceId, taskIndex) => {
        const instance = instancesById.get(instanceId);
        if (!instance) {
          context.addIssue({
            code: "custom",
            message: "Daily plan references a missing task instance.",
            path: ["dailyPlans", index, "taskInstanceIds", taskIndex],
          });
          return;
        }
        if (instance.date !== plan.date) {
          context.addIssue({
            code: "custom",
            message: "Daily plan and task instance dates must match.",
            path: ["dailyPlans", index, "taskInstanceIds", taskIndex],
          });
        }
        if (referencedInstanceIds.has(instanceId)) {
          context.addIssue({
            code: "custom",
            message: "A daily task instance can belong to only one daily plan.",
            path: ["dailyPlans", index, "taskInstanceIds", taskIndex],
          });
        }
        referencedInstanceIds.add(instanceId);
      });
    });

    data.dailyTaskInstances.forEach((instance, index) => {
      if (!referencedInstanceIds.has(instance.id)) {
        context.addIssue({
          code: "custom",
          message: "Every daily task instance must belong to its date's daily plan.",
          path: ["dailyTaskInstances", index, "id"],
        });
      }
    });

    if (data.focusTimer) {
      const timerInstance = instancesById.get(data.focusTimer.instanceId);
      if (!timerInstance) {
        context.addIssue({
          code: "custom",
          message: "Focus timer references a missing daily task instance.",
          path: ["focusTimer", "instanceId"],
        });
      } else if (
        (data.focusTimer.status === "running" && timerInstance.status !== "in_progress") ||
        (data.focusTimer.status === "paused" && timerInstance.status !== "paused")
      ) {
        context.addIssue({
          code: "custom",
          message: "Focus timer and daily task execution statuses must agree.",
          path: ["focusTimer", "status"],
        });
      }
    }

    const versionsByRoutine = new Map<string, typeof data.routineVersions>();
    data.routineVersions.forEach((version) => {
      const versions = versionsByRoutine.get(version.routineId) ?? [];
      versions.push(version);
      versionsByRoutine.set(version.routineId, versions);
    });
    versionsByRoutine.forEach((versions) => {
      const sorted = [...versions].sort((left, right) =>
        left.activeFrom.localeCompare(right.activeFrom),
      );
      const numbers = new Set<number>();
      sorted.forEach((version, index) => {
        if (numbers.has(version.versionNumber)) {
          context.addIssue({
            code: "custom",
            message: "Routine version numbers must be unique within a routine.",
            path: ["routineVersions", data.routineVersions.indexOf(version), "versionNumber"],
          });
        }
        numbers.add(version.versionNumber);
        const previous = sorted[index - 1];
        if (previous && (!previous.activeTo || previous.activeTo >= version.activeFrom)) {
          context.addIssue({
            code: "custom",
            message: "Routine version date ranges cannot overlap.",
            path: ["routineVersions", data.routineVersions.indexOf(version), "activeFrom"],
          });
        }
      });
    });

    if (data.settings.defaultRoutineId && !routineIds.has(data.settings.defaultRoutineId)) {
      context.addIssue({
        code: "custom",
        message: "Default routine must reference an existing routine.",
        path: ["settings", "defaultRoutineId"],
      });
    }

    data.routineTasks.forEach((task, index) => {
      if (!routineIds.has(task.routineId)) {
        context.addIssue({
          code: "custom",
          message: "Routine task references a missing routine.",
          path: ["routineTasks", index, "routineId"],
        });
      }
      if (task.projectId && !projectIds.has(task.projectId)) {
        context.addIssue({
          code: "custom",
          message: "Routine task references a missing project.",
          path: ["routineTasks", index, "projectId"],
        });
      }
      if (task.goalId && !goalIds.has(task.goalId)) {
        context.addIssue({
          code: "custom",
          message: "Routine task references a missing goal.",
          path: ["routineTasks", index, "goalId"],
        });
      }
    });

    data.goals.forEach((goal, index) => {
      if (goal.projectId && !projectIds.has(goal.projectId)) {
        context.addIssue({
          code: "custom",
          message: "Goal references a missing project.",
          path: ["goals", index, "projectId"],
        });
      }
    });

    const dailyLogDates = new Set<string>();
    data.dailyLogs.forEach((log, index) => {
      if (dailyLogDates.has(log.date)) {
        context.addIssue({
          code: "custom",
          message: `Only one daily log is allowed for ${log.date}.`,
          path: ["dailyLogs", index, "date"],
        });
      }
      dailyLogDates.add(log.date);
    });

    data.dailyTaskInstances.forEach((instance, index) => {
      if (instance.rescheduledFromInstanceId && !instanceIds.has(instance.rescheduledFromInstanceId)) {
        context.addIssue({
          code: "custom",
          message: "Rescheduled task references a missing source instance.",
          path: ["dailyTaskInstances", index, "rescheduledFromInstanceId"],
        });
      }

      const statusIds = new Set<string>();
      instance.statusHistory.forEach((change, changeIndex) => {
        if (statusIds.has(change.id)) {
          context.addIssue({
            code: "custom",
            message: "Status history IDs must be unique within an instance.",
            path: ["dailyTaskInstances", index, "statusHistory", changeIndex, "id"],
          });
        }
        statusIds.add(change.id);
      });
    });
  });

export const exportEnvelopeSchema = z
  .object({
    application: z.literal(APPLICATION_ID),
    exportedAt: dateTimeSchema,
    data: z.unknown(),
  })
  .strict();
