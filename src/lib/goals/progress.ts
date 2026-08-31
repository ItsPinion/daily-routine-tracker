import type { AppData, DailyTaskInstance, Goal } from "@/types";

export interface GoalContributionEntry {
  instanceId: string;
  date: string;
  title: string;
  value: number;
  unit: string;
  status: DailyTaskInstance["status"];
}

export interface GoalProgressSummary {
  goal: Goal;
  manualValue: number;
  linkedValue: number;
  effectiveValue: number;
  percentage: number;
  supported: boolean;
  contributionCount: number;
  linkedTemplateCount: number;
  entries: GoalContributionEntry[];
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}

function normalizeUnit(unit: string) {
  const normalized = unit.trim().toLowerCase().replaceAll(" ", "_");
  const aliases: Record<string, string> = {
    hour: "hours",
    hr: "hours",
    hrs: "hours",
    minute: "minutes",
    min: "minutes",
    mins: "minutes",
    task: "tasks",
    session: "sessions",
  };
  return aliases[normalized] ?? normalized;
}

function contributionForInstance(instance: DailyTaskInstance, goalUnit: string) {
  const unit = normalizeUnit(goalUnit);
  if (unit === "hours") return instance.actualDuration > 0 ? instance.actualDuration / 60 : 0;
  if (unit === "minutes") return instance.actualDuration;
  if (unit === "tasks" || unit === "sessions") {
    return instance.status === "completed" ? 1 : 0;
  }
  if (
    instance.actualValue !== null &&
    instance.snapshot.targetUnit &&
    normalizeUnit(instance.snapshot.targetUnit) === unit
  ) {
    return instance.actualValue;
  }
  return 0;
}

function isSupportedGoalUnit(data: AppData, goal: Goal) {
  const unit = normalizeUnit(goal.unit);
  if (["hours", "minutes", "tasks", "sessions"].includes(unit)) return true;
  return data.dailyTaskInstances.some(
    (instance) =>
      instance.snapshot.goalId === goal.id &&
      instance.snapshot.targetUnit !== null &&
      normalizeUnit(instance.snapshot.targetUnit) === unit,
  ) || data.routineTasks.some(
    (task) =>
      task.goalId === goal.id &&
      task.targetUnit !== null &&
      normalizeUnit(task.targetUnit) === unit,
  );
}

export function calculateGoalProgress(data: AppData, goal: Goal): GoalProgressSummary {
  const supported = isSupportedGoalUnit(data, goal);
  const linkedInstances = data.dailyTaskInstances.filter(
    (instance) => instance.snapshot.goalId === goal.id,
  );
  const entries = linkedInstances
    .map((instance) => ({
      instanceId: instance.id,
      date: instance.date,
      title: instance.snapshot.title,
      value: round(contributionForInstance(instance, goal.unit)),
      unit: goal.unit,
      status: instance.status,
    }))
    .filter((entry) => entry.value > 0)
    .sort((left, right) => right.date.localeCompare(left.date));
  const linkedValue = round(entries.reduce((sum, entry) => sum + entry.value, 0));
  const effectiveValue = round(
    goal.progressMode === "manual"
      ? goal.manualValue
      : goal.progressMode === "linked_tasks"
        ? linkedValue
        : goal.manualValue + linkedValue,
  );

  return {
    goal,
    manualValue: goal.manualValue,
    linkedValue,
    effectiveValue,
    percentage: goal.targetValue > 0
      ? Math.min(100, Math.round((effectiveValue / goal.targetValue) * 100))
      : 0,
    supported,
    contributionCount: entries.length,
    linkedTemplateCount: data.routineTasks.filter((task) => task.goalId === goal.id).length,
    entries,
  };
}

export function goalsNeedingProgressSync(data: AppData) {
  return data.goals
    .map((goal) => calculateGoalProgress(data, goal))
    .filter((summary) => Math.abs(summary.goal.currentValue - summary.effectiveValue) > 0.001)
    .map((summary) => summary.goal.id);
}

export function synchronizeGoalProgressInData(
  data: AppData,
  goalIds: string[] = data.goals.map((goal) => goal.id),
  now = new Date(),
) {
  const ids = new Set(goalIds);
  for (const goal of data.goals) {
    if (!ids.has(goal.id)) continue;
    const summary = calculateGoalProgress(data, goal);
    if (Math.abs(goal.currentValue - summary.effectiveValue) <= 0.001) continue;
    goal.currentValue = summary.effectiveValue;
    goal.updatedAt = now.toISOString();
  }
}
