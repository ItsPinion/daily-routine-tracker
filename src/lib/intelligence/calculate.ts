import { calculateDailyAnalytics } from "@/lib/analytics";
import { toLocalDateKey } from "@/lib/dates";
import type { AppData, DailyTaskInstance } from "@/types";
import { calculateAdaptiveInsights } from "./adaptive";

export type IntelligenceKind =
  | "recorded_fact"
  | "calculated_metric"
  | "statistical_pattern"
  | "suggestion";

export interface IntelligenceInsight {
  id: string;
  kind: IntelligenceKind;
  title: string;
  detail: string;
  evidence: string;
  sampleSize: number;
}

export interface IntelligenceReadiness {
  recordedDays: number;
  totalTaskInstances: number;
  timedCompletions: number;
  postponements: number;
  bestDurationSample: number;
  bestWindowSample: number;
  lighterDaySample: number;
  fullerDaySample: number;
}

export interface RoutineIntelligence {
  facts: IntelligenceInsight[];
  metrics: IntelligenceInsight[];
  patterns: IntelligenceInsight[];
  suggestions: IntelligenceInsight[];
  readiness: IntelligenceReadiness;
  dateRange: { first: string; last: string } | null;
}

export const INTELLIGENCE_THRESHOLDS = {
  durationMetric: 3,
  durationPattern: 5,
  scheduleWindow: 8,
  schedulePostponements: 4,
  workloadGroup: 4,
  meaningfulDifferencePoints: 15,
} as const;

function average(values: number[]) {
  return values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : 0;
}

function formatDuration(minutes: number) {
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded} minutes`;
  const hours = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

function completedTimedInstances(data: AppData) {
  return data.dailyTaskInstances.filter(
    (instance) =>
      instance.status === "completed" &&
      instance.actualDuration > 0 &&
      (instance.snapshot.estimatedDuration ?? 0) > 0,
  );
}

function groupDurationSamples(instances: DailyTaskInstance[]) {
  const groups = new Map<
    string,
    { title: string; actual: number[]; planned: number[] }
  >();
  for (const instance of instances) {
    const group = groups.get(instance.taskId) ?? {
      title: instance.snapshot.title,
      actual: [],
      planned: [],
    };
    group.title = instance.snapshot.title;
    group.actual.push(instance.actualDuration);
    group.planned.push(instance.snapshot.estimatedDuration ?? 0);
    groups.set(instance.taskId, group);
  }
  return [...groups.entries()]
    .map(([taskId, group]) => ({
      taskId,
      title: group.title,
      sampleSize: group.actual.length,
      averageActual: average(group.actual),
      averagePlanned: average(group.planned),
    }))
    .sort((left, right) => {
      const sampleDifference = right.sampleSize - left.sampleSize;
      if (sampleDifference) return sampleDifference;
      const leftDeviation = left.averagePlanned > 0
        ? Math.abs(left.averageActual - left.averagePlanned) / left.averagePlanned
        : 0;
      const rightDeviation = right.averagePlanned > 0
        ? Math.abs(right.averageActual - right.averagePlanned) / right.averagePlanned
        : 0;
      return rightDeviation - leftDeviation;
    });
}

function windowKey(time: string) {
  const hour = Number(time.slice(0, 2));
  const start = Math.floor(hour / 2) * 2;
  return {
    key: `${String(start).padStart(2, "0")}:00–${String(start + 2).padStart(2, "0")}:00`,
    start,
  };
}

function scheduleWindowSamples(data: AppData) {
  const windows = new Map<
    string,
    { start: number; total: number; postponed: number }
  >();
  for (const instance of data.dailyTaskInstances) {
    const plannedStart = instance.snapshot.scheduledStart;
    if (!plannedStart || instance.status === "rescheduled") continue;
    const window = windowKey(plannedStart);
    const current = windows.get(window.key) ?? {
      start: window.start,
      total: 0,
      postponed: 0,
    };
    current.total += 1;
    const wasPostponed =
      instance.scheduledStartOverride !== null &&
      instance.scheduledStartOverride !== instance.snapshot.scheduledStart;
    if (wasPostponed) current.postponed += 1;
    windows.set(window.key, current);
  }
  return [...windows.entries()]
    .map(([window, value]) => ({ window, ...value }))
    .sort((left, right) => right.total - left.total);
}

function workloadSamples(data: AppData, now: Date) {
  const dates = data.dailyPlans.map((plan) => plan.date).sort();
  const days = dates
    .map((date) => calculateDailyAnalytics(data, date, now))
    .filter((day) => day !== null);
  const lighter = days.filter((day) => day.taskCount < 8);
  const fuller = days.filter((day) => day.taskCount >= 8);
  return {
    lighter,
    fuller,
    lighterAverage: average(lighter.map((day) => day.completionPercentage)),
    fullerAverage: average(fuller.map((day) => day.completionPercentage)),
  };
}

export function calculateRoutineIntelligence(
  data: AppData,
  now = new Date(),
): RoutineIntelligence {
  const today = toLocalDateKey(now);
  const plans = data.dailyPlans
    .filter((plan) => plan.date <= today)
    .sort((left, right) => left.date.localeCompare(right.date));
  const planIds = new Set(plans.flatMap((plan) => plan.taskInstanceIds));
  const scopedData: AppData = {
    ...data,
    dailyPlans: plans,
    dailyTaskInstances: data.dailyTaskInstances.filter((instance) => planIds.has(instance.id)),
  };
  const instances = scopedData.dailyTaskInstances;
  const timed = completedTimedInstances(scopedData);
  const durationGroups = groupDurationSamples(timed);
  const windows = scheduleWindowSamples(scopedData);
  const workload = workloadSamples(scopedData, now);
  const adaptive = calculateAdaptiveInsights(scopedData, now);
  const postponements = instances.filter(
    (instance) =>
      instance.scheduledStartOverride !== null &&
      instance.scheduledStartOverride !== instance.snapshot.scheduledStart,
  ).length;
  const facts: IntelligenceInsight[] = [];
  const metrics: IntelligenceInsight[] = [];
  const patterns: IntelligenceInsight[] = [];
  const suggestions: IntelligenceInsight[] = [];

  if (plans.length > 0) {
    facts.push({
      id: "history-volume",
      kind: "recorded_fact",
      title: `${plans.length} recorded plan day${plans.length === 1 ? "" : "s"}`,
      detail: `${instances.length} task instances are available for local analysis.`,
      evidence: "Direct count of persisted daily plans and task instances.",
      sampleSize: plans.length,
    });
  }
  const trackedMinutes = instances.reduce(
    (sum, instance) => sum + instance.actualDuration,
    0,
  );
  if (trackedMinutes > 0) {
    facts.push({
      id: "tracked-time",
      kind: "recorded_fact",
      title: `${formatDuration(trackedMinutes)} recorded`,
      detail: `${timed.length} completed tasks contain both planned and actual duration.`,
      evidence: "Sum of persisted actual task duration.",
      sampleSize: instances.filter((instance) => instance.actualDuration > 0).length,
    });
  }

  for (const group of durationGroups
    .filter((item) => item.sampleSize >= INTELLIGENCE_THRESHOLDS.durationMetric)
    .slice(0, 4)) {
    const difference = group.averageActual - group.averagePlanned;
    metrics.push({
      id: `duration-${group.taskId}`,
      kind: "calculated_metric",
      title: `${group.title}: ${formatDuration(group.averageActual)} average`,
      detail: `${formatDuration(group.averagePlanned)} average planned duration; ${difference >= 0 ? "+" : "−"}${formatDuration(Math.abs(difference))} difference.`,
      evidence: `Mean of ${group.sampleSize} completed timed instances.`,
      sampleSize: group.sampleSize,
    });

    const relativeDifference = group.averagePlanned > 0
      ? Math.abs(difference) / group.averagePlanned
      : 0;
    if (
      group.sampleSize >= INTELLIGENCE_THRESHOLDS.durationPattern &&
      relativeDifference >= 0.15 &&
      Math.abs(difference) >= 10
    ) {
      const direction = difference > 0 ? "longer" : "shorter";
      patterns.push({
        id: `duration-pattern-${group.taskId}`,
        kind: "statistical_pattern",
        title: `${group.title} consistently runs ${direction} than planned`,
        detail: `Average actual duration is ${formatDuration(group.averageActual)} versus ${formatDuration(group.averagePlanned)} planned (${Math.round(relativeDifference * 100)}% difference).`,
        evidence: `${group.sampleSize} completed timed observations; threshold is ${INTELLIGENCE_THRESHOLDS.durationPattern}.`,
        sampleSize: group.sampleSize,
      });
      suggestions.push({
        id: `duration-suggestion-${group.taskId}`,
        kind: "suggestion",
        title: `Adjust ${group.title} toward ${formatDuration(group.averageActual)}`,
        detail: `Using the recorded average may reduce recurring planning deviation.`,
        evidence: `Derived from the duration pattern above; no external recommendation service used.`,
        sampleSize: group.sampleSize,
      });
    }
  }

  for (const window of windows) {
    const rate = window.total ? (window.postponed / window.total) * 100 : 0;
    if (
      window.total >= INTELLIGENCE_THRESHOLDS.scheduleWindow &&
      window.postponed >= INTELLIGENCE_THRESHOLDS.schedulePostponements &&
      rate >= 40
    ) {
      patterns.push({
        id: `postpone-${window.window}`,
        kind: "statistical_pattern",
        title: `Tasks planned for ${window.window} are often postponed`,
        detail: `${window.postponed} of ${window.total} tasks in this window were moved (${Math.round(rate)}%).`,
        evidence: `Requires at least ${INTELLIGENCE_THRESHOLDS.scheduleWindow} scheduled tasks and ${INTELLIGENCE_THRESHOLDS.schedulePostponements} postponements.`,
        sampleSize: window.total,
      });
      suggestions.push({
        id: `postpone-suggestion-${window.window}`,
        kind: "suggestion",
        title: `Review the ${window.window} planning window`,
        detail: "Consider moving demanding tasks or protecting this period before changing the whole routine.",
        evidence: "Derived only from the qualifying postponement pattern.",
        sampleSize: window.total,
      });
    }
  }

  if (
    workload.lighter.length >= INTELLIGENCE_THRESHOLDS.workloadGroup &&
    workload.fuller.length >= INTELLIGENCE_THRESHOLDS.workloadGroup
  ) {
    const difference = workload.lighterAverage - workload.fullerAverage;
    if (Math.abs(difference) >= INTELLIGENCE_THRESHOLDS.meaningfulDifferencePoints) {
      const lighterWins = difference > 0;
      patterns.push({
        id: "workload-completion",
        kind: "statistical_pattern",
        title: `${lighterWins ? "Lighter" : "Fuller"} days have higher completion`,
        detail: `${Math.round(workload.lighterAverage)}% average with fewer than 8 tasks versus ${Math.round(workload.fullerAverage)}% with 8 or more.`,
        evidence: `${workload.lighter.length} lighter and ${workload.fuller.length} fuller recorded days.`,
        sampleSize: workload.lighter.length + workload.fuller.length,
      });
      if (lighterWins) {
        suggestions.push({
          id: "workload-suggestion",
          kind: "suggestion",
          title: "Consider planning fewer than 8 tasks",
          detail: "Test a lighter plan and compare future completion before making it permanent.",
          evidence: "Derived from the qualifying workload-size pattern.",
          sampleSize: workload.lighter.length + workload.fuller.length,
        });
      }
    }
  }

  return {
    facts,
    metrics: [...metrics, ...adaptive.metrics],
    patterns: [...patterns, ...adaptive.patterns],
    suggestions: [...suggestions, ...adaptive.suggestions],
    readiness: {
      recordedDays: plans.length,
      totalTaskInstances: instances.length,
      timedCompletions: timed.length,
      postponements,
      bestDurationSample: durationGroups[0]?.sampleSize ?? 0,
      bestWindowSample: windows[0]?.total ?? 0,
      lighterDaySample: workload.lighter.length,
      fullerDaySample: workload.fuller.length,
    },
    dateRange: plans.length
      ? { first: plans[0].date, last: plans.at(-1)!.date }
      : null,
  };
}
