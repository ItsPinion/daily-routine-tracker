/**
 * Domain storage conventions:
 * - Calendar dates are local YYYY-MM-DD values.
 * - Timestamps are absolute ISO-8601 values.
 * - Durations are decimal minutes.
 * - Progress and scores use a 0–100 scale.
 */
export type ISODateTime = string;
export type ISODate = string;
export type EntityId = string;

export type RoutineDayType = "any" | "weekday" | "weekend" | "custom";
export type TaskPriority = "low" | "medium" | "high" | "critical";
export type TaskType = "time_block" | "duration" | "quantity" | "checklist";
export type TaskStatus =
  | "pending"
  | "in_progress"
  | "paused"
  | "completed"
  | "partially_completed"
  | "skipped"
  | "missed"
  | "rescheduled";
export type GoalStatus = "not_started" | "in_progress" | "completed" | "paused";
export type GoalProgressMode = "manual" | "linked_tasks" | "combined";
export type ProjectStatus = "active" | "on_hold" | "completed" | "archived";
export type ProjectProgressMode = "manual" | "task_completion";

export interface TimestampedEntity {
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

/** A reusable schedule definition. Editing it never mutates generated daily records. */
export interface Routine extends TimestampedEntity {
  id: EntityId;
  name: string;
  description: string;
  dayType: RoutineDayType;
  /** Sunday = 0 through Saturday = 6. Used only when dayType is custom. */
  customDays: number[];
  isActive: boolean;
  color: string;
}

export interface RecurrenceRule {
  frequency: "daily" | "weekly" | "custom";
  interval: number;
  /** Sunday = 0 through Saturday = 6. */
  daysOfWeek: number[];
  startDate: ISODate;
  endDate: ISODate | null;
}

/** A mutable template used only to generate future DailyTaskInstances. */
export interface RoutineTask extends TimestampedEntity {
  id: EntityId;
  routineId: EntityId;
  title: string;
  description: string;
  category: string;
  priority: TaskPriority;
  type: TaskType;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  /** Planned duration in decimal minutes. */
  estimatedDuration: number | null;
  targetValue: number | null;
  targetUnit: string | null;
  order: number;
  isRecurring: boolean;
  recurrence: RecurrenceRule | null;
  /** Optional attribution links. Project/goal progress is derived from daily instances. */
  projectId: EntityId | null;
  goalId: EntityId | null;
}

/**
 * Immutable task data copied when a daily instance is generated. Names are
 * included with IDs so history remains readable after linked entities change.
 */
export interface RoutineVersionRoutineSnapshot {
  name: string;
  description: string;
  dayType: RoutineDayType;
  customDays: number[];
  color: string;
}

export interface RoutineVersionTaskSnapshot {
  sourceTaskId: EntityId;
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
  order: number;
  isRecurring: boolean;
  recurrence: RecurrenceRule | null;
  projectId: EntityId | null;
  goalId: EntityId | null;
}

export interface RoutineVersion extends TimestampedEntity {
  id: EntityId;
  routineId: EntityId;
  versionNumber: number;
  name: string;
  notes: string;
  activeFrom: ISODate;
  activeTo: ISODate | null;
  routineSnapshot: RoutineVersionRoutineSnapshot;
  taskSnapshots: RoutineVersionTaskSnapshot[];
}

export interface RoutineTaskSnapshot {
  routineId: EntityId;
  routineName: string;
  sourceTaskUpdatedAt: ISODateTime;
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
  order: number;
  projectId: EntityId | null;
  projectName: string | null;
  goalId: EntityId | null;
  goalTitle: string | null;
}

export interface TaskStatusChange {
  id: EntityId;
  fromStatus: TaskStatus | null;
  toStatus: TaskStatus;
  changedAt: ISODateTime;
  reason: string | null;
}

/** A durable historical record; it never renders through the mutable task template. */
export interface DailyTaskInstance extends TimestampedEntity {
  id: EntityId;
  /** Soft source reference. The instance remains valid if the template is deleted. */
  taskId: EntityId;
  date: ISODate;
  status: TaskStatus;
  startedAt: ISODateTime | null;
  completedAt: ISODateTime | null;
  /** Operational schedule changes; the immutable snapshot remains the original plan. */
  scheduledStartOverride: string | null;
  scheduledEndOverride: string | null;
  /** Actual duration in decimal minutes. */
  actualDuration: number;
  /** Quantity completed for quantity-based work. */
  actualValue: number | null;
  progress: number;
  skipReason: string | null;
  notes: string;
  /** Rescheduling closes this record and creates a linked record on the new date. */
  rescheduledTo: ISODate | null;
  rescheduledFromInstanceId: EntityId | null;
  statusHistory: TaskStatusChange[];
  snapshot: RoutineTaskSnapshot;
}

export type DailyPlanSource = "routine" | "mixed" | "manual";

/**
 * Records which plan was materialized for a date. Its task list is frozen once
 * generated so later routine edits affect future dates only.
 */
export interface DailyPlan extends TimestampedEntity {
  id: EntityId;
  date: ISODate;
  source: DailyPlanSource;
  routineId: EntityId | null;
  routineName: string | null;
  routineUpdatedAt: ISODateTime | null;
  routineVersionId: EntityId | null;
  routineVersionNumber: number | null;
  routineVersionName: string | null;
  generatedAt: ISODateTime;
  taskInstanceIds: EntityId[];
}

export interface FocusTimer {
  id: EntityId;
  instanceId: EntityId;
  status: "running" | "paused";
  /** Accumulated completed timer segments in seconds. */
  accumulatedSeconds: number;
  /** Start of the current running segment; null while paused. */
  segmentStartedAt: ISODateTime | null;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface DailyScoreComponent {
  key: string;
  label: string;
  score: number;
  weight: number;
  explanation: string;
}

export interface DailyScoreBreakdown {
  algorithmVersion: number;
  calculatedAt: ISODateTime;
  total: number;
  components: DailyScoreComponent[];
}

/** At most one daily log may exist for each local calendar date. */
export interface DailyLog extends TimestampedEntity {
  id: EntityId;
  date: ISODate;
  energy: number | null;
  focus: number | null;
  stress: number | null;
  notes: string;
  dailyScore: number | null;
  scoreBreakdown: DailyScoreBreakdown | null;
}

/** Project metrics are derived from task-instance snapshots containing this ID. */
export interface Project extends TimestampedEntity {
  id: EntityId;
  name: string;
  description: string;
  category: string;
  status: ProjectStatus;
  progressMode: ProjectProgressMode;
  manualProgress: number;
  /** Cached effective progress from the selected progress mode. */
  progress: number;
  color: string;
}

/** Goal values may be updated manually or by linked task execution in a later phase. */
export interface Goal extends TimestampedEntity {
  id: EntityId;
  title: string;
  description: string;
  targetValue: number;
  /** Cached effective progress used for consistent exports and analytics. */
  currentValue: number;
  /** User-entered progress retained independently from linked task contributions. */
  manualValue: number;
  progressMode: GoalProgressMode;
  unit: string;
  deadline: ISODate | null;
  status: GoalStatus;
  projectId: EntityId | null;
}

export interface NotificationPreferences {
  taskReminders: boolean;
  routineReminders: boolean;
  dailyPlanning: boolean;
  weeklyReview: boolean;
  dailyPlanningTime: string;
  weeklyReviewDay: number;
  weeklyReviewTime: string;
}

export interface AppSettings {
  theme: "light" | "dark" | "system";
  defaultRoutineId: EntityId | null;
  weekStartsOn: 0 | 1;
  timeFormat: "12h" | "24h";
  notifications: NotificationPreferences;
}

export interface AppMeta {
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  lastExportedAt: ISODateTime | null;
}

export interface AppData {
  schemaVersion: number;
  meta: AppMeta;
  routines: Routine[];
  routineTasks: RoutineTask[];
  routineVersions: RoutineVersion[];
  dailyPlans: DailyPlan[];
  dailyTaskInstances: DailyTaskInstance[];
  dailyLogs: DailyLog[];
  focusTimer: FocusTimer | null;
  projects: Project[];
  goals: Goal[];
  settings: AppSettings;
}

export interface EntityCollectionMap {
  routines: Routine;
  routineTasks: RoutineTask;
  routineVersions: RoutineVersion;
  dailyPlans: DailyPlan;
  dailyTaskInstances: DailyTaskInstance;
  dailyLogs: DailyLog;
  projects: Project;
  goals: Goal;
}

export type EntityCollectionName = keyof EntityCollectionMap;
