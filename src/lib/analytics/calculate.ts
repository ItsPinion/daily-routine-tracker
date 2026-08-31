import { getEffectiveActualDuration, getEffectiveScheduledEnd } from "@/lib/daily";
import {
  addDaysToDateKey,
  parseLocalDateKey,
  toLocalDateKey,
} from "@/lib/dates";
import type {
  AppData,
  DailyScoreBreakdown,
  DailyTaskInstance,
  Goal,
  ISODate,
} from "@/types";

export interface CategoryAnalytics {
  category: string;
  taskCount: number;
  dayCount: number;
  completedCount: number;
  completionRate: number;
  plannedMinutes: number;
  actualMinutes: number;
}

export interface DailyAnalytics {
  date: ISODate;
  taskCount: number;
  completedTasks: number;
  missedTasks: number;
  skippedTasks: number;
  partialTasks: number;
  completionPercentage: number;
  priorityCompletion: number | null;
  plannedMinutes: number;
  actualMinutes: number;
  planningDeviation: number;
  planningAccuracy: number | null;
  dailyScore: number | null;
  scoreBreakdown: DailyScoreBreakdown | null;
  categories: CategoryAnalytics[];
}

export interface WeeklyAnalytics {
  startDate: ISODate;
  endDate: ISODate;
  days: Array<DailyAnalytics | null>;
  plannedDays: number;
  averageCompletion: number | null;
  totalProductiveMinutes: number;
  averageDailyScore: number | null;
  bestDay: DailyAnalytics | null;
  worstDay: DailyAnalytics | null;
  mostConsistentCategory: CategoryAnalytics | null;
  leastConsistentCategory: CategoryAnalytics | null;
  planningAccuracy: number | null;
  categories: CategoryAnalytics[];
}

export interface GoalAnalytics {
  goal: Goal;
  percentage: number;
}

export interface MonthlyAnalytics {
  month: string;
  days: Array<{ date: ISODate; analytics: DailyAnalytics | null }>;
  plannedDays: number;
  averageCompletion: number | null;
  consistency: number | null;
  totalTrackedMinutes: number;
  totalPlannedMinutes: number;
  planningAccuracy: number | null;
  categories: CategoryAnalytics[];
  goals: GoalAnalytics[];
}

function round(value: number) {
  return Math.round(value * 10) / 10;
}

function taskProgress(instance: DailyTaskInstance) {
  return instance.status === "completed" ? 100 : instance.progress;
}

function isEffectivelyMissed(instance: DailyTaskInstance, date: ISODate, now: Date) {
  if (instance.status === "missed") return true;
  if (!["pending", "in_progress", "paused"].includes(instance.status)) return false;
  const today = toLocalDateKey(now);
  if (date < today) return true;
  const effectiveEnd = getEffectiveScheduledEnd(instance);
  if (date > today || !effectiveEnd) return false;
  const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  return effectiveEnd < currentTime;
}

function accuracy(planned: number, actual: number) {
  if (planned <= 0) return null;
  return Math.max(0, Math.round(100 - (Math.abs(actual - planned) / planned) * 100));
}

function aggregateCategories(
  entries: Array<{ instance: DailyTaskInstance; actualMinutes: number }>,
): CategoryAnalytics[] {
  const categories = new Map<
    string,
    { taskCount: number; completedCount: number; progress: number; planned: number; actual: number }
  >();

  for (const { instance, actualMinutes } of entries) {
    const category = instance.snapshot.category;
    const current = categories.get(category) ?? {
      taskCount: 0,
      completedCount: 0,
      progress: 0,
      planned: 0,
      actual: 0,
    };
    current.taskCount += 1;
    current.completedCount += instance.status === "completed" ? 1 : 0;
    current.progress += taskProgress(instance);
    current.planned += instance.snapshot.estimatedDuration ?? 0;
    current.actual += actualMinutes;
    categories.set(category, current);
  }

  return [...categories.entries()]
    .map(([category, value]) => ({
      category,
      taskCount: value.taskCount,
      dayCount: 1,
      completedCount: value.completedCount,
      completionRate: value.taskCount ? Math.round(value.progress / value.taskCount) : 0,
      plannedMinutes: round(value.planned),
      actualMinutes: round(value.actual),
    }))
    .sort((left, right) => right.plannedMinutes - left.plannedMinutes || left.category.localeCompare(right.category));
}

function planInstances(data: AppData, date: ISODate) {
  const plan = data.dailyPlans.find((candidate) => candidate.date === date);
  if (!plan) return null;
  const byId = new Map(data.dailyTaskInstances.map((instance) => [instance.id, instance]));
  return plan.taskInstanceIds
    .map((id) => byId.get(id))
    .filter((instance): instance is DailyTaskInstance => Boolean(instance));
}

export function calculateDailyAnalytics(
  data: AppData,
  date: ISODate,
  now = new Date(),
): DailyAnalytics | null {
  const instances = planInstances(data, date);
  if (!instances) return null;
  const withActual = instances.map((instance) => ({
    instance,
    actualMinutes: getEffectiveActualDuration(instance, now),
  }));
  const progressTotal = instances.reduce((sum, instance) => sum + taskProgress(instance), 0);
  const priorityTasks = instances.filter((instance) =>
    ["high", "critical"].includes(instance.snapshot.priority),
  );
  const plannedMinutes = instances.reduce(
    (sum, instance) => sum + (instance.snapshot.estimatedDuration ?? 0),
    0,
  );
  const actualMinutes = withActual.reduce((sum, item) => sum + item.actualMinutes, 0);
  const dailyLog = data.dailyLogs.find((log) => log.date === date);

  return {
    date,
    taskCount: instances.length,
    completedTasks: instances.filter((instance) => instance.status === "completed").length,
    missedTasks: instances.filter((instance) => isEffectivelyMissed(instance, date, now)).length,
    skippedTasks: instances.filter((instance) => instance.status === "skipped").length,
    partialTasks: instances.filter((instance) => instance.status === "partially_completed").length,
    completionPercentage: instances.length ? Math.round(progressTotal / instances.length) : 0,
    priorityCompletion: priorityTasks.length
      ? Math.round(
          priorityTasks.reduce((sum, instance) => sum + taskProgress(instance), 0) /
            priorityTasks.length,
        )
      : null,
    plannedMinutes: round(plannedMinutes),
    actualMinutes: round(actualMinutes),
    planningDeviation: round(actualMinutes - plannedMinutes),
    planningAccuracy: accuracy(plannedMinutes, actualMinutes),
    dailyScore: dailyLog?.dailyScore ?? null,
    scoreBreakdown: dailyLog?.scoreBreakdown ?? null,
    categories: aggregateCategories(withActual),
  };
}

function mergeCategoryAnalytics(days: DailyAnalytics[]) {
  const merged = new Map<
    string,
    { taskCount: number; dayCount: number; completedCount: number; weightedProgress: number; planned: number; actual: number }
  >();
  for (const day of days) {
    for (const category of day.categories) {
      const current = merged.get(category.category) ?? {
        taskCount: 0,
        dayCount: 0,
        completedCount: 0,
        weightedProgress: 0,
        planned: 0,
        actual: 0,
      };
      current.taskCount += category.taskCount;
      current.dayCount += 1;
      current.completedCount += category.completedCount;
      current.weightedProgress += category.completionRate * category.taskCount;
      current.planned += category.plannedMinutes;
      current.actual += category.actualMinutes;
      merged.set(category.category, current);
    }
  }
  return [...merged.entries()]
    .map(([category, value]) => ({
      category,
      taskCount: value.taskCount,
      dayCount: value.dayCount,
      completedCount: value.completedCount,
      completionRate: value.taskCount
        ? Math.round(value.weightedProgress / value.taskCount)
        : 0,
      plannedMinutes: round(value.planned),
      actualMinutes: round(value.actual),
    }))
    .sort((left, right) => right.taskCount - left.taskCount || left.category.localeCompare(right.category));
}

export function getWeekStart(date: ISODate, weekStartsOn: 0 | 1) {
  const parsed = parseLocalDateKey(date);
  const difference = (parsed.getDay() - weekStartsOn + 7) % 7;
  parsed.setDate(parsed.getDate() - difference);
  return toLocalDateKey(parsed);
}

export function calculateWeeklyAnalytics(
  data: AppData,
  anchorDate: ISODate,
  now = new Date(),
  weekStartsOn: 0 | 1 = data.settings.weekStartsOn,
): WeeklyAnalytics {
  const startDate = getWeekStart(anchorDate, weekStartsOn);
  const dates = Array.from({ length: 7 }, (_, index) => addDaysToDateKey(startDate, index));
  const days = dates.map((date) => calculateDailyAnalytics(data, date, now));
  const planned = days.filter((day): day is DailyAnalytics => day !== null);
  const categories = mergeCategoryAnalytics(planned);
  const comparableCategories = categories.filter((category) => category.dayCount >= 2);
  const sortedByConsistency = [...comparableCategories].sort(
    (left, right) => right.completionRate - left.completionRate || right.taskCount - left.taskCount,
  );
  const plannedMinutes = planned.reduce((sum, day) => sum + day.plannedMinutes, 0);
  const actualMinutes = planned.reduce((sum, day) => sum + day.actualMinutes, 0);
  const scoredDays = planned.filter((day) => day.dailyScore !== null);
  const rankedDays = [...planned].sort(
    (left, right) => right.completionPercentage - left.completionPercentage || right.actualMinutes - left.actualMinutes,
  );

  return {
    startDate,
    endDate: dates[6],
    days,
    plannedDays: planned.length,
    averageCompletion: planned.length
      ? Math.round(planned.reduce((sum, day) => sum + day.completionPercentage, 0) / planned.length)
      : null,
    totalProductiveMinutes: round(actualMinutes),
    averageDailyScore: scoredDays.length
      ? Math.round(scoredDays.reduce((sum, day) => sum + (day.dailyScore ?? 0), 0) / scoredDays.length)
      : null,
    bestDay: rankedDays.length >= 2 ? rankedDays[0] : null,
    worstDay: rankedDays.length >= 2 ? rankedDays.at(-1) ?? null : null,
    mostConsistentCategory: sortedByConsistency[0] ?? null,
    leastConsistentCategory:
      sortedByConsistency.length >= 2 ? sortedByConsistency.at(-1) ?? null : null,
    planningAccuracy: accuracy(plannedMinutes, actualMinutes),
    categories,
  };
}

function daysInMonth(month: string) {
  const [year, monthIndex] = month.split("-").map(Number);
  return new Date(year, monthIndex, 0).getDate();
}

export function calculateMonthlyAnalytics(
  data: AppData,
  month: string,
  now = new Date(),
): MonthlyAnalytics {
  const count = daysInMonth(month);
  const days = Array.from({ length: count }, (_, index) => {
    const date = `${month}-${String(index + 1).padStart(2, "0")}`;
    return { date, analytics: calculateDailyAnalytics(data, date, now) };
  });
  const planned = days
    .map((day) => day.analytics)
    .filter((day): day is DailyAnalytics => day !== null);
  const plannedMinutes = planned.reduce((sum, day) => sum + day.plannedMinutes, 0);
  const actualMinutes = planned.reduce((sum, day) => sum + day.actualMinutes, 0);

  return {
    month,
    days,
    plannedDays: planned.length,
    averageCompletion: planned.length
      ? Math.round(planned.reduce((sum, day) => sum + day.completionPercentage, 0) / planned.length)
      : null,
    consistency: planned.length
      ? Math.round((planned.filter((day) => day.completionPercentage >= 80).length / planned.length) * 100)
      : null,
    totalTrackedMinutes: round(actualMinutes),
    totalPlannedMinutes: round(plannedMinutes),
    planningAccuracy: accuracy(plannedMinutes, actualMinutes),
    categories: mergeCategoryAnalytics(planned),
    goals: data.goals.map((goal) => ({
      goal,
      percentage: goal.targetValue > 0
        ? Math.min(100, Math.round((goal.currentValue / goal.targetValue) * 100))
        : 0,
    })),
  };
}
