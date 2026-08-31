import {
  calculateWeeklyAnalytics,
  getWeekStart,
  type CategoryAnalytics,
  type DailyAnalytics,
  type WeeklyAnalytics,
} from "@/lib/analytics";
import { addDaysToDateKey } from "@/lib/dates";
import type { AppData, DailyTaskInstance, ISODate } from "@/types";

export type ReviewObservationKind = "recorded_fact" | "calculated_metric" | "observation";

export interface ReviewObservation {
  id: string;
  kind: ReviewObservationKind;
  title: string;
  detail: string;
}

export interface WeeklyReview {
  startDate: ISODate;
  endDate: ISODate;
  recordedDays: number;
  averageCompletion: number | null;
  completedTasks: number;
  totalTasks: number;
  missedTasks: number;
  skippedTasks: number;
  partialTasks: number;
  productiveMinutes: number;
  deepWorkMinutes: number;
  averageDailyScore: number | null;
  planningAccuracy: number | null;
  bestCategory: CategoryAnalytics | null;
  needsAttentionCategory: CategoryAnalytics | null;
  days: Array<DailyAnalytics | null>;
  categories: CategoryAnalytics[];
  observations: ReviewObservation[];
  insufficientDataReasons: string[];
  analytics: WeeklyAnalytics;
}

function instancesInRange(data: AppData, startDate: ISODate, endDate: ISODate) {
  const plans = data.dailyPlans.filter(
    (plan) => plan.date >= startDate && plan.date <= endDate,
  );
  const ids = new Set(plans.flatMap((plan) => plan.taskInstanceIds));
  return data.dailyTaskInstances.filter((instance) => ids.has(instance.id));
}

function isDeepWork(instance: DailyTaskInstance) {
  return (
    ["high", "critical"].includes(instance.snapshot.priority) &&
    ["duration", "quantity"].includes(instance.snapshot.type)
  );
}

function buildObservations(
  analytics: WeeklyAnalytics,
  instances: DailyTaskInstance[],
  bestCategory: CategoryAnalytics | null,
  needsAttentionCategory: CategoryAnalytics | null,
) {
  const observations: ReviewObservation[] = [];
  const completedTasks = instances.filter((instance) => instance.status === "completed").length;
  const missedTasks = instances.filter((instance) => instance.status === "missed").length;
  const skippedTasks = instances.filter((instance) => instance.status === "skipped").length;
  const timedSamples = instances.filter(
    (instance) =>
      (instance.snapshot.estimatedDuration ?? 0) > 0 && instance.actualDuration > 0,
  );
  const scoredDays = analytics.days.filter(
    (day): day is DailyAnalytics => day?.dailyScore !== null && day !== null,
  );

  if (analytics.plannedDays >= 2) {
    observations.push({
      id: "completion-fact",
      kind: "recorded_fact",
      title: `${completedTasks} of ${instances.length} tasks completed`,
      detail: `${analytics.averageCompletion ?? 0}% average completion across ${analytics.plannedDays} recorded days.`,
    });
  }

  if (bestCategory) {
    observations.push({
      id: "best-category",
      kind: "calculated_metric",
      title: `${bestCategory.category} was the strongest category`,
      detail: `${bestCategory.completionRate}% completion across ${bestCategory.taskCount} tasks on ${bestCategory.dayCount} recorded days.`,
    });
  }

  if (
    bestCategory &&
    needsAttentionCategory &&
    bestCategory.category !== needsAttentionCategory.category &&
    bestCategory.completionRate - needsAttentionCategory.completionRate >= 10
  ) {
    observations.push({
      id: "category-gap",
      kind: "observation",
      title: `${needsAttentionCategory.category} needs attention`,
      detail: `Its ${needsAttentionCategory.completionRate}% completion rate was ${bestCategory.completionRate - needsAttentionCategory.completionRate} points below ${bestCategory.category}.`,
    });
  }

  if (analytics.planningAccuracy !== null && timedSamples.length >= 3) {
    observations.push({
      id: "planning-accuracy",
      kind: "calculated_metric",
      title: `${analytics.planningAccuracy}% planning accuracy`,
      detail: `Calculated from ${timedSamples.length} tasks with both planned and recorded duration.`,
    });
  }

  if (missedTasks + skippedTasks > 0) {
    observations.push({
      id: "outcomes-fact",
      kind: "recorded_fact",
      title: `${missedTasks} missed and ${skippedTasks} skipped`,
      detail: "These are persisted task outcomes; no reason or conclusion is inferred.",
    });
  }

  if (scoredDays.length >= 2 && analytics.averageDailyScore !== null) {
    observations.push({
      id: "score-average",
      kind: "calculated_metric",
      title: `${analytics.averageDailyScore} average daily score`,
      detail: `Based on ${scoredDays.length} days with a transparent score breakdown.`,
    });
  }

  return observations;
}

export function calculateWeeklyReview(
  data: AppData,
  anchorDate: ISODate,
  now = new Date(),
): WeeklyReview {
  const analytics = calculateWeeklyAnalytics(
    data,
    anchorDate,
    now,
    data.settings.weekStartsOn,
  );
  const instances = instancesInRange(data, analytics.startDate, analytics.endDate);
  const eligibleCategories = analytics.categories
    .filter((category) => category.dayCount >= 2)
    .sort(
      (left, right) =>
        right.completionRate - left.completionRate || right.taskCount - left.taskCount,
    );
  const bestCategory = eligibleCategories[0] ?? null;
  const needsAttentionCategory =
    eligibleCategories.length >= 2 ? eligibleCategories.at(-1) ?? null : null;
  const observations = buildObservations(
    analytics,
    instances,
    bestCategory,
    needsAttentionCategory,
  );
  const insufficientDataReasons: string[] = [];
  if (analytics.plannedDays < 2) {
    insufficientDataReasons.push("At least two recorded plan days are needed for a weekly summary.");
  }
  if (!bestCategory) {
    insufficientDataReasons.push("Category highlights require a category on at least two recorded days.");
  }
  if (
    instances.filter(
      (instance) =>
        (instance.snapshot.estimatedDuration ?? 0) > 0 && instance.actualDuration > 0,
    ).length < 3
  ) {
    insufficientDataReasons.push("Planning accuracy observations require at least three timed tasks.");
  }

  return {
    startDate: analytics.startDate,
    endDate: analytics.endDate,
    recordedDays: analytics.plannedDays,
    averageCompletion: analytics.averageCompletion,
    completedTasks: instances.filter((instance) => instance.status === "completed").length,
    totalTasks: instances.length,
    missedTasks: instances.filter((instance) => instance.status === "missed").length,
    skippedTasks: instances.filter((instance) => instance.status === "skipped").length,
    partialTasks: instances.filter((instance) => instance.status === "partially_completed").length,
    productiveMinutes: analytics.totalProductiveMinutes,
    deepWorkMinutes: instances
      .filter(isDeepWork)
      .reduce((sum, instance) => sum + instance.actualDuration, 0),
    averageDailyScore: analytics.averageDailyScore,
    planningAccuracy: analytics.planningAccuracy,
    bestCategory,
    needsAttentionCategory,
    days: analytics.days,
    categories: analytics.categories,
    observations,
    insufficientDataReasons,
    analytics,
  };
}

export function previousWeekAnchor(date: ISODate, weekStartsOn: 0 | 1) {
  return addDaysToDateKey(getWeekStart(date, weekStartsOn), -1);
}
