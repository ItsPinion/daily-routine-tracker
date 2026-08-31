import { calculateDailyAnalytics } from "@/lib/analytics";
import type { AppData, RoutineVersion } from "@/types";

export interface RoutineVersionPerformance {
  version: RoutineVersion;
  recordedDays: number;
  averageCompletion: number | null;
  consistency: number | null;
  productiveMinutes: number;
  planningAccuracy: number | null;
  averageDailyScore: number | null;
  completedTasks: number;
  totalTasks: number;
  plannedMinutesPerDay: number;
}

export type VersionComparisonVerdict =
  | "improved"
  | "declined"
  | "mixed"
  | "insufficient";

export interface RoutineVersionComparison {
  baseline: RoutineVersionPerformance;
  candidate: RoutineVersionPerformance;
  completionDelta: number | null;
  consistencyDelta: number | null;
  planningAccuracyDelta: number | null;
  scoreDelta: number | null;
  verdict: VersionComparisonVerdict;
  explanation: string;
}

function mean(values: number[]) {
  return values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : null;
}

function accuracy(planned: number, actual: number) {
  if (planned <= 0) return null;
  return Math.max(0, Math.round(100 - (Math.abs(actual - planned) / planned) * 100));
}

export function calculateRoutineVersionPerformance(
  data: AppData,
  version: RoutineVersion,
  now = new Date(),
): RoutineVersionPerformance {
  const plans = data.dailyPlans.filter(
    (plan) => plan.routineVersionId === version.id,
  );
  const days = plans
    .map((plan) => calculateDailyAnalytics(data, plan.date, now))
    .filter((day) => day !== null);
  const plannedMinutes = days.reduce((sum, day) => sum + day.plannedMinutes, 0);
  const actualMinutes = days.reduce((sum, day) => sum + day.actualMinutes, 0);
  const scored = days
    .map((day) => day.dailyScore)
    .filter((score): score is number => score !== null);

  return {
    version,
    recordedDays: days.length,
    averageCompletion: mean(days.map((day) => day.completionPercentage)) !== null
      ? Math.round(mean(days.map((day) => day.completionPercentage))!)
      : null,
    consistency: days.length
      ? Math.round((days.filter((day) => day.completionPercentage >= 80).length / days.length) * 100)
      : null,
    productiveMinutes: actualMinutes,
    planningAccuracy: accuracy(plannedMinutes, actualMinutes),
    averageDailyScore: scored.length ? Math.round(mean(scored)!) : null,
    completedTasks: days.reduce((sum, day) => sum + day.completedTasks, 0),
    totalTasks: days.reduce((sum, day) => sum + day.taskCount, 0),
    plannedMinutesPerDay: version.taskSnapshots.reduce(
      (sum, task) => sum + (task.estimatedDuration ?? 0),
      0,
    ),
  };
}

function delta(candidate: number | null, baseline: number | null) {
  return candidate === null || baseline === null ? null : candidate - baseline;
}

export function compareRoutineVersions(
  baseline: RoutineVersionPerformance,
  candidate: RoutineVersionPerformance,
): RoutineVersionComparison {
  const completionDelta = delta(candidate.averageCompletion, baseline.averageCompletion);
  const consistencyDelta = delta(candidate.consistency, baseline.consistency);
  const planningAccuracyDelta = delta(candidate.planningAccuracy, baseline.planningAccuracy);
  const scoreDelta = delta(candidate.averageDailyScore, baseline.averageDailyScore);
  let verdict: VersionComparisonVerdict = "mixed";
  let explanation = "Recorded metrics moved in different directions; no clear improvement is claimed.";

  if (baseline.recordedDays < 3 || candidate.recordedDays < 3) {
    verdict = "insufficient";
    explanation = "Each version needs at least three recorded plan days before comparison.";
  } else if (
    completionDelta !== null &&
    consistencyDelta !== null &&
    completionDelta >= 5 &&
    consistencyDelta >= 0
  ) {
    verdict = "improved";
    explanation = "The newer version is associated with higher completion without lower consistency.";
  } else if (
    completionDelta !== null &&
    consistencyDelta !== null &&
    completionDelta <= -5 &&
    consistencyDelta <= 0
  ) {
    verdict = "declined";
    explanation = "The newer version is associated with lower completion without higher consistency.";
  }

  return {
    baseline,
    candidate,
    completionDelta,
    consistencyDelta,
    planningAccuracyDelta,
    scoreDelta,
    verdict,
    explanation,
  };
}
