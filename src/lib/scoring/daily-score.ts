import { createId } from "@/lib/ids";
import { addDaysToDateKey } from "@/lib/dates";
import type {
  AppData,
  DailyScoreBreakdown,
  DailyScoreComponent,
  DailyTaskInstance,
  ISODate,
} from "@/types";

export const DAILY_SCORE_ALGORITHM_VERSION = 2;

interface CandidateComponent extends Omit<DailyScoreComponent, "weight"> {
  baseWeight: number;
}

export interface DailyScoreResult {
  breakdown: DailyScoreBreakdown;
  unavailableFactors: string[];
}

export const DAILY_SCORE_FACTORS = [
  { key: "completion", label: "Task completion", baseWeight: 0.4 },
  { key: "priority", label: "Priority completion", baseWeight: 0.2 },
  { key: "time_adherence", label: "Time adherence", baseWeight: 0.15 },
  { key: "planning_accuracy", label: "Planning accuracy", baseWeight: 0.15 },
  { key: "consistency", label: "Consistency", baseWeight: 0.1 },
] as const;

function clamp(value: number) {
  return Math.max(0, Math.min(100, value));
}

function taskProgress(instance: DailyTaskInstance) {
  return instance.status === "completed" ? 100 : instance.progress;
}

function instancesForDate(data: AppData, date: ISODate) {
  const plan = data.dailyPlans.find((candidate) => candidate.date === date);
  if (!plan) return null;
  const byId = new Map(data.dailyTaskInstances.map((instance) => [instance.id, instance]));
  return plan.taskInstanceIds
    .map((id) => byId.get(id))
    .filter((instance): instance is DailyTaskInstance => Boolean(instance));
}

function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function timestampToLocalMinutes(timestamp: string) {
  const date = new Date(timestamp);
  return date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
}

function completionComponent(instances: DailyTaskInstance[]): CandidateComponent {
  const score = instances.length
    ? Math.round(instances.reduce((sum, instance) => sum + taskProgress(instance), 0) / instances.length)
    : 0;
  return {
    key: "completion",
    label: "Task completion",
    score,
    baseWeight: 0.4,
    explanation: `${score}% average progress across ${instances.length} planned task${instances.length === 1 ? "" : "s"}. Partial completion is included.`,
  };
}

function priorityComponent(instances: DailyTaskInstance[]): CandidateComponent | null {
  const priority = instances.filter((instance) =>
    ["high", "critical"].includes(instance.snapshot.priority),
  );
  if (!priority.length) return null;
  const score = Math.round(
    priority.reduce((sum, instance) => sum + taskProgress(instance), 0) / priority.length,
  );
  return {
    key: "priority",
    label: "Priority completion",
    score,
    baseWeight: 0.2,
    explanation: `${score}% progress across ${priority.length} high or critical priority task${priority.length === 1 ? "" : "s"}.`,
  };
}

function timeAdherenceComponent(instances: DailyTaskInstance[]): CandidateComponent | null {
  const samples = instances.filter(
    (instance) => instance.startedAt && instance.snapshot.scheduledStart,
  );
  if (!samples.length) return null;
  const scores = samples.map((instance) => {
    const planned = timeToMinutes(instance.snapshot.scheduledStart!);
    const actual = timestampToLocalMinutes(instance.startedAt!);
    const rawDifference = Math.abs(actual - planned);
    const difference = Math.min(rawDifference, 1440 - rawDifference);
    return clamp(100 - (difference / 60) * 100);
  });
  const score = Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length);
  return {
    key: "time_adherence",
    label: "Time adherence",
    score,
    baseWeight: 0.15,
    explanation: `${score}% adherence across ${samples.length} task${samples.length === 1 ? "" : "s"} with both planned and recorded start times. A difference of 60 minutes scores 0.`,
  };
}

function planningAccuracyComponent(instances: DailyTaskInstance[]): CandidateComponent | null {
  const samples = instances.filter(
    (instance) =>
      (instance.snapshot.estimatedDuration ?? 0) > 0 && instance.actualDuration > 0,
  );
  if (!samples.length) return null;
  const scores = samples.map((instance) => {
    const planned = instance.snapshot.estimatedDuration!;
    return clamp(100 - (Math.abs(instance.actualDuration - planned) / planned) * 100);
  });
  const score = Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length);
  return {
    key: "planning_accuracy",
    label: "Planning accuracy",
    score,
    baseWeight: 0.15,
    explanation: `${score}% average duration accuracy across ${samples.length} task${samples.length === 1 ? "" : "s"} with recorded time.`,
  };
}

function consistencyComponent(data: AppData, date: ISODate): CandidateComponent | null {
  const prior: number[] = [];
  for (let offset = 1; offset <= 7; offset += 1) {
    const instances = instancesForDate(data, addDaysToDateKey(date, -offset));
    if (!instances?.length) continue;
    prior.push(
      Math.round(
        instances.reduce((sum, instance) => sum + taskProgress(instance), 0) /
          instances.length,
      ),
    );
  }
  if (prior.length < 3) return null;
  const score = Math.round(prior.reduce((sum, value) => sum + value, 0) / prior.length);
  return {
    key: "consistency",
    label: "Consistency",
    score,
    baseWeight: 0.1,
    explanation: `${score}% average completion across ${prior.length} recorded plan days in the previous 7 days.`,
  };
}

export function calculateDailyScore(
  data: AppData,
  date: ISODate,
  now = new Date(),
): DailyScoreResult | null {
  const instances = instancesForDate(data, date);
  if (!instances?.length) return null;

  const candidates: Array<CandidateComponent | null> = [
    completionComponent(instances),
    priorityComponent(instances),
    timeAdherenceComponent(instances),
    planningAccuracyComponent(instances),
    consistencyComponent(data, date),
  ];
  const available = candidates.filter(
    (component): component is CandidateComponent => component !== null,
  );
  const availableKeys = new Set(available.map((component) => component.key));
  const unavailableFactors = DAILY_SCORE_FACTORS.filter((factor) => !availableKeys.has(factor.key)).map(
    (factor) => factor.label,
  );
  const weightTotal = available.reduce((sum, component) => sum + component.baseWeight, 0);
  const components: DailyScoreComponent[] = available.map((component) => ({
    key: component.key,
    label: component.label,
    score: component.score,
    weight: component.baseWeight / weightTotal,
    explanation: component.explanation,
  }));
  const total = Math.round(
    components.reduce((sum, component) => sum + component.score * component.weight, 0),
  );

  return {
    breakdown: {
      algorithmVersion: DAILY_SCORE_ALGORITHM_VERSION,
      calculatedAt: now.toISOString(),
      total,
      components,
    },
    unavailableFactors,
  };
}

interface ScoreWriteOptions {
  now?: Date;
  createId?: (prefix: string) => string;
}

export function recalculateDailyScoreInData(
  data: AppData,
  date: ISODate,
  options: ScoreWriteOptions = {},
) {
  const now = options.now ?? new Date();
  const result = calculateDailyScore(data, date, now);
  const existing = data.dailyLogs.find((log) => log.date === date);

  if (!result) {
    if (existing) {
      existing.dailyScore = null;
      existing.scoreBreakdown = null;
      existing.updatedAt = now.toISOString();
    }
    return null;
  }

  if (existing) {
    existing.dailyScore = result.breakdown.total;
    existing.scoreBreakdown = result.breakdown;
    existing.updatedAt = now.toISOString();
    return existing;
  }

  const timestamp = now.toISOString();
  const createIdFactory = options.createId ?? createId;
  const dailyLog = {
    id: createIdFactory("daily-log"),
    date,
    energy: null,
    focus: null,
    stress: null,
    notes: "",
    dailyScore: result.breakdown.total,
    scoreBreakdown: result.breakdown,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  data.dailyLogs.push(dailyLog);
  return dailyLog;
}

function scoreSourceUpdatedAt(data: AppData, date: ISODate) {
  const relevantDates = new Set([date]);
  for (let offset = 1; offset <= 7; offset += 1) {
    relevantDates.add(addDaysToDateKey(date, -offset));
  }
  const planIds = new Set(
    data.dailyPlans
      .filter((plan) => relevantDates.has(plan.date))
      .flatMap((plan) => plan.taskInstanceIds),
  );
  const timestamps = [
    ...data.dailyPlans.filter((plan) => relevantDates.has(plan.date)).map((plan) => plan.updatedAt),
    ...data.dailyTaskInstances.filter((instance) => planIds.has(instance.id)).map((instance) => instance.updatedAt),
  ];
  return timestamps.sort().at(-1) ?? null;
}

export function datesNeedingScoreRecalculation(data: AppData) {
  return data.dailyPlans
    .filter((plan) => plan.taskInstanceIds.length > 0)
    .filter((plan) => {
      const log = data.dailyLogs.find((candidate) => candidate.date === plan.date);
      const breakdown = log?.scoreBreakdown;
      if (!breakdown || breakdown.algorithmVersion !== DAILY_SCORE_ALGORITHM_VERSION) {
        return true;
      }
      const sourceUpdatedAt = scoreSourceUpdatedAt(data, plan.date);
      return Boolean(sourceUpdatedAt && breakdown.calculatedAt < sourceUpdatedAt);
    })
    .map((plan) => plan.date)
    .sort();
}
