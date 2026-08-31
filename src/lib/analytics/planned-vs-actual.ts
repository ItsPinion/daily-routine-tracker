import { getEffectiveActualDuration } from "@/lib/daily";
import type { AppData, DailyTaskInstance, ISODate } from "@/types";

export type PlanningObservationType =
  | "underestimated"
  | "overestimated"
  | "less_completed"
  | "more_completed";

export interface CategoryPlanActual {
  category: string;
  taskCount: number;
  completedTasks: number;
  plannedMinutes: number;
  actualMinutes: number;
  deviationMinutes: number;
  planningAccuracy: number | null;
  timedSamples: number;
  estimationRatio: number | null;
  averageTimedDeviation: number | null;
  deliveryPercentage: number;
}

export interface PlanningObservation {
  id: string;
  type: PlanningObservationType;
  category: string;
  title: string;
  detail: string;
  evidence: string;
  sampleSize: number;
}

export interface PlannedVsActualAnalysis {
  startDate: ISODate;
  endDate: ISODate;
  recordedDays: number;
  totalTasks: number;
  completedTasks: number;
  plannedMinutes: number;
  actualMinutes: number;
  deviationMinutes: number;
  planningAccuracy: number | null;
  timedSamples: number;
  categories: CategoryPlanActual[];
  observations: PlanningObservation[];
}

export const PLAN_ACTUAL_THRESHOLDS = {
  estimationSamples: 3,
  estimationDifferenceRatio: 0.15,
  averageDurationDifferenceMinutes: 10,
  deliverySamples: 5,
  deliveryLowPercentage: 80,
  deliveryHighPercentage: 110,
} as const;

function round(value: number) {
  return Math.round(value * 10) / 10;
}

function accuracy(planned: number, actual: number) {
  if (planned <= 0) return null;
  return Math.max(0, Math.round(100 - (Math.abs(actual - planned) / planned) * 100));
}

function delivery(instance: DailyTaskInstance) {
  if (
    instance.snapshot.type === "quantity" &&
    (instance.snapshot.targetValue ?? 0) > 0 &&
    instance.actualValue !== null
  ) {
    return (instance.actualValue / instance.snapshot.targetValue!) * 100;
  }
  return instance.status === "completed" ? 100 : instance.progress;
}

export function calculatePlannedVsActual(
  data: AppData,
  startDate: ISODate,
  endDate: ISODate,
  now = new Date(),
): PlannedVsActualAnalysis {
  const plans = data.dailyPlans.filter(
    (plan) => plan.date >= startDate && plan.date <= endDate,
  );
  const ids = new Set(plans.flatMap((plan) => plan.taskInstanceIds));
  const allInstances = data.dailyTaskInstances.filter((instance) => ids.has(instance.id));
  const plannedInstances = allInstances.filter(
    (instance) => instance.status !== "rescheduled",
  );
  const categories = new Map<
    string,
    {
      taskCount: number;
      completedTasks: number;
      planned: number;
      actual: number;
      timedPlanned: number;
      timedActual: number;
      timedSamples: number;
      deliveryTotal: number;
    }
  >();

  for (const instance of allInstances) {
    const category = instance.snapshot.category;
    const current = categories.get(category) ?? {
      taskCount: 0,
      completedTasks: 0,
      planned: 0,
      actual: 0,
      timedPlanned: 0,
      timedActual: 0,
      timedSamples: 0,
      deliveryTotal: 0,
    };
    const actualDuration = getEffectiveActualDuration(instance, now);
    current.actual += actualDuration;

    if (instance.status !== "rescheduled") {
      const estimated = instance.snapshot.estimatedDuration ?? 0;
      current.taskCount += 1;
      current.completedTasks += instance.status === "completed" ? 1 : 0;
      current.planned += estimated;
      current.deliveryTotal += delivery(instance);
      if (estimated > 0 && actualDuration > 0) {
        current.timedPlanned += estimated;
        current.timedActual += actualDuration;
        current.timedSamples += 1;
      }
    }
    categories.set(category, current);
  }

  const categoryResults: CategoryPlanActual[] = [...categories.entries()]
    .map(([category, value]) => {
      const estimationRatio = value.timedPlanned > 0
        ? value.timedActual / value.timedPlanned
        : null;
      return {
        category,
        taskCount: value.taskCount,
        completedTasks: value.completedTasks,
        plannedMinutes: round(value.planned),
        actualMinutes: round(value.actual),
        deviationMinutes: round(value.actual - value.planned),
        planningAccuracy: accuracy(value.planned, value.actual),
        timedSamples: value.timedSamples,
        estimationRatio,
        averageTimedDeviation: value.timedSamples
          ? round((value.timedActual - value.timedPlanned) / value.timedSamples)
          : null,
        deliveryPercentage: value.taskCount
          ? Math.round(value.deliveryTotal / value.taskCount)
          : 0,
      };
    })
    .sort(
      (left, right) =>
        right.plannedMinutes - left.plannedMinutes ||
        left.category.localeCompare(right.category),
    );

  const observations: PlanningObservation[] = [];
  for (const category of categoryResults) {
    if (
      category.timedSamples >= PLAN_ACTUAL_THRESHOLDS.estimationSamples &&
      category.estimationRatio !== null &&
      category.averageTimedDeviation !== null &&
      Math.abs(category.estimationRatio - 1) >= PLAN_ACTUAL_THRESHOLDS.estimationDifferenceRatio &&
      Math.abs(category.averageTimedDeviation) >= PLAN_ACTUAL_THRESHOLDS.averageDurationDifferenceMinutes
    ) {
      const underestimated = category.estimationRatio > 1;
      observations.push({
        id: `${underestimated ? "under" : "over"}-${category.category}`,
        type: underestimated ? "underestimated" : "overestimated",
        category: category.category,
        title: `${category.category} is consistently ${underestimated ? "underestimated" : "overestimated"}`,
        detail: `Executed timed work averaged ${Math.abs(Math.round(category.averageTimedDeviation))} minutes ${underestimated ? "over" : "under"} its estimate per task.`,
        evidence: `${category.timedSamples} tasks with both planned and actual duration; aggregate ratio ${Math.round(category.estimationRatio * 100)}%.`,
        sampleSize: category.timedSamples,
      });
    }

    if (category.taskCount >= PLAN_ACTUAL_THRESHOLDS.deliverySamples) {
      if (category.deliveryPercentage <= PLAN_ACTUAL_THRESHOLDS.deliveryLowPercentage) {
        observations.push({
          id: `less-${category.category}`,
          type: "less_completed",
          category: category.category,
          title: `${category.category} completes less than planned`,
          detail: `${category.deliveryPercentage}% average delivery against the planned task or quantity target.`,
          evidence: `${category.taskCount} planned task instances; threshold is ${PLAN_ACTUAL_THRESHOLDS.deliveryLowPercentage}% or lower.`,
          sampleSize: category.taskCount,
        });
      } else if (category.deliveryPercentage >= PLAN_ACTUAL_THRESHOLDS.deliveryHighPercentage) {
        observations.push({
          id: `more-${category.category}`,
          type: "more_completed",
          category: category.category,
          title: `${category.category} completes more than planned`,
          detail: `${category.deliveryPercentage}% average delivery, including quantity work above target.`,
          evidence: `${category.taskCount} planned task instances; threshold is ${PLAN_ACTUAL_THRESHOLDS.deliveryHighPercentage}% or higher.`,
          sampleSize: category.taskCount,
        });
      }
    }
  }

  const plannedMinutes = plannedInstances.reduce(
    (sum, instance) => sum + (instance.snapshot.estimatedDuration ?? 0),
    0,
  );
  const actualMinutes = allInstances.reduce(
    (sum, instance) => sum + getEffectiveActualDuration(instance, now),
    0,
  );

  return {
    startDate,
    endDate,
    recordedDays: plans.length,
    totalTasks: plannedInstances.length,
    completedTasks: plannedInstances.filter((instance) => instance.status === "completed").length,
    plannedMinutes: round(plannedMinutes),
    actualMinutes: round(actualMinutes),
    deviationMinutes: round(actualMinutes - plannedMinutes),
    planningAccuracy: accuracy(plannedMinutes, actualMinutes),
    timedSamples: categoryResults.reduce((sum, category) => sum + category.timedSamples, 0),
    categories: categoryResults,
    observations,
  };
}
