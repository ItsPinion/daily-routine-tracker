import { toLocalDateKey } from "@/lib/dates";
import type { AppData, DailyTaskInstance } from "@/types";
import type { IntelligenceInsight } from "./calculate";

const MIN_REPEAT_SAMPLES = 3;
const MIN_WEEKDAY_DAYS = 3;
const MIN_WINDOW_SAMPLES = 6;
const MIN_DURATION_SAMPLES = 5;

function mean(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function formatMinutes(value: number) {
  const minutes = Math.round(value);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

function weekdayName(day: number) {
  return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][day];
}

function completed(instance: DailyTaskInstance) {
  return instance.status === "completed" || instance.progress >= 100;
}

function isUnfinishedHistorical(instance: DailyTaskInstance, today: string) {
  if (instance.date >= today) return false;
  return ["missed", "skipped", "pending", "in_progress", "paused", "partially_completed"].includes(instance.status);
}

export function calculateAdaptiveInsights(data: AppData, now = new Date()) {
  const today = toLocalDateKey(now);
  const plans = data.dailyPlans.filter((plan) => plan.date <= today);
  const planIds = new Set(plans.flatMap((plan) => plan.taskInstanceIds));
  const instances = data.dailyTaskInstances.filter((item) => planIds.has(item.id));
  const outcomeInstances = instances.filter((item) => item.status !== "rescheduled");
  const byId = new Map(outcomeInstances.map((item) => [item.id, item]));
  const patterns: IntelligenceInsight[] = [];
  const suggestions: IntelligenceInsight[] = [];
  const metrics: IntelligenceInsight[] = [];

  // Compare repeated plan-day outcomes by weekday, not individual task rows.
  const weekdays = new Map<number, number[]>();
  for (const plan of plans) {
    const day = new Date(`${plan.date}T12:00:00`).getDay();
    const dayInstances = plan.taskInstanceIds.map((id) => byId.get(id)).filter((item): item is DailyTaskInstance => Boolean(item));
    if (!dayInstances.length) continue;
    const rate = dayInstances.reduce((sum, item) => sum + (completed(item) ? 100 : item.progress), 0) / dayInstances.length;
    const values = weekdays.get(day) ?? [];
    values.push(rate);
    weekdays.set(day, values);
  }
  const weekdayGroups = [...weekdays.entries()]
    .filter(([, values]) => values.length >= MIN_WEEKDAY_DAYS)
    .map(([day, values]) => ({ day, values, average: mean(values) }));
  if (weekdayGroups.length >= 2) {
    const best = [...weekdayGroups].sort((a, b) => b.average - a.average)[0];
    const worst = [...weekdayGroups].sort((a, b) => a.average - b.average)[0];
    const difference = best.average - worst.average;
    if (difference >= 15) {
      patterns.push({
        id: "weekday-productivity-pattern",
        kind: "statistical_pattern",
        title: `${weekdayName(best.day)} is a stronger execution day than ${weekdayName(worst.day)}`,
        detail: `Average completion is ${Math.round(best.average)}% on ${weekdayName(best.day)} versus ${Math.round(worst.average)}% on ${weekdayName(worst.day)}.`,
        evidence: `Based on ${best.values.length} ${weekdayName(best.day)} plans and ${worst.values.length} ${weekdayName(worst.day)} plans; requires at least ${MIN_WEEKDAY_DAYS} plans per weekday.`,
        sampleSize: best.values.length + worst.values.length,
      });
      suggestions.push({
        id: "weekday-schedule-suggestion",
        kind: "suggestion",
        title: `Protect ${weekdayName(best.day)} for demanding work`,
        detail: `Consider placing high-priority or cognitively demanding tasks on ${weekdayName(best.day)} and keeping ${weekdayName(worst.day)} lighter. Test the change before making it permanent.`,
        evidence: "Derived from repeated weekday completion rates; this is an association, not a causal claim.",
        sampleSize: best.values.length + worst.values.length,
      });
    }
  }

  // Identify task templates with repeated unfinished outcomes.
  const taskGroups = new Map<string, DailyTaskInstance[]>();
  for (const instance of outcomeInstances) {
    const group = taskGroups.get(instance.taskId) ?? [];
    group.push(instance);
    taskGroups.set(instance.taskId, group);
  }
  for (const [taskId, group] of taskGroups) {
    if (group.length < MIN_REPEAT_SAMPLES) continue;
    const unfinished = group.filter((item) => isUnfinishedHistorical(item, today));
    const rate = unfinished.length / group.length;
    if (unfinished.length >= 2 && rate >= 0.4) {
      const title = group.at(-1)?.snapshot.title ?? "Repeated task";
      patterns.push({
        id: `missed-task-pattern-${taskId}`,
        kind: "statistical_pattern",
        title: `${title} is frequently left unfinished`,
        detail: `${unfinished.length} of ${group.length} recorded occurrences (${Math.round(rate * 100)}%) were missed, skipped, or left incomplete after their scheduled day.`,
        evidence: `Repeated task history; requires at least ${MIN_REPEAT_SAMPLES} occurrences and a 40% unfinished rate.`,
        sampleSize: group.length,
      });
      suggestions.push({
        id: `missed-task-suggestion-${taskId}`,
        kind: "suggestion",
        title: `Rework the plan for ${title}`,
        detail: "Try reducing its scope, changing its scheduled time, or lowering its frequency. Keep the change only if future completion improves.",
        evidence: "Based on historical task outcomes; skipped tasks are counted as unfinished, not assumed to be failures of motivation.",
        sampleSize: group.length,
      });
    }
  }

  // Recommend a robust typical duration plus a small planning buffer.
  const timedGroups = new Map<string, DailyTaskInstance[]>();
  for (const instance of instances) {
    if (instance.status !== "completed" || instance.actualDuration <= 0 || (instance.snapshot.estimatedDuration ?? 0) <= 0) continue;
    const group = timedGroups.get(instance.taskId) ?? [];
    group.push(instance);
    timedGroups.set(instance.taskId, group);
  }
  for (const [taskId, group] of timedGroups) {
    if (group.length < MIN_DURATION_SAMPLES) continue;
    const planned = mean(group.map((item) => item.snapshot.estimatedDuration ?? 0));
    const typical = median(group.map((item) => item.actualDuration));
    const recommended = Math.max(5, Math.ceil((typical * 1.1) / 5) * 5);
    if (planned > 0 && Math.abs(recommended - planned) / planned >= 0.1) {
      const title = group.at(-1)?.snapshot.title ?? "Task";
      metrics.push({
        id: `duration-recommendation-metric-${taskId}`,
        kind: "calculated_metric",
        title: `${title}: ${formatMinutes(recommended)} suggested block`,
        detail: `Median actual duration is ${formatMinutes(typical)}; the estimate adds a 10% buffer and rounds up to five-minute increments.`,
        evidence: `Median of ${group.length} completed timed observations; compared with ${formatMinutes(planned)} average planned duration.`,
        sampleSize: group.length,
      });
      suggestions.push({
        id: `duration-recommendation-${taskId}`,
        kind: "suggestion",
        title: `Test a ${formatMinutes(recommended)} estimate for ${title}`,
        detail: "Use this as a starting estimate, then compare the next few actual durations. It is not an automatic schedule change.",
        evidence: "Robust median-based estimate with a 10% planning buffer; requires at least five timed completions.",
        sampleSize: group.length,
      });
    }
  }

  // Find time windows with a persistently lower completion rate than the full history.
  const windows = new Map<string, { completed: number; total: number }>();
  for (const instance of outcomeInstances) {
    const start = instance.snapshot.scheduledStart;
    if (!start || instance.status === "rescheduled") continue;
    const hour = Number(start.slice(0, 2));
    if (!Number.isFinite(hour)) continue;
    const key = `${String(Math.floor(hour / 2) * 2).padStart(2, "0")}:00–${String(Math.floor(hour / 2) * 2 + 2).padStart(2, "0")}:00`;
    const value = windows.get(key) ?? { completed: 0, total: 0 };
    value.total += 1;
    value.completed += completed(instance) ? 1 : 0;
    windows.set(key, value);
  }
  const overallRate = outcomeInstances.length ? outcomeInstances.filter(completed).length / outcomeInstances.length : 0;
  for (const [window, value] of windows) {
    const rate = value.total ? value.completed / value.total : 0;
    if (value.total >= MIN_WINDOW_SAMPLES && overallRate - rate >= 0.15) {
      patterns.push({
        id: `low-completion-window-${window}`,
        kind: "statistical_pattern",
        title: `Tasks planned for ${window} have lower completion`,
        detail: `${Math.round(rate * 100)}% completion in this window versus ${Math.round(overallRate * 100)}% across all recorded tasks.`,
        evidence: `${value.completed} of ${value.total} tasks completed; requires at least ${MIN_WINDOW_SAMPLES} observations and a 15-point gap.`,
        sampleSize: value.total,
      });
      suggestions.push({
        id: `schedule-window-suggestion-${window}`,
        kind: "suggestion",
        title: `Review the ${window} schedule`,
        detail: "Consider moving flexible or demanding tasks to a better-performing window, or reducing the workload in this period. Validate the change against future results.",
        evidence: "Based on historical completion by original scheduled start time; no causal inference is made.",
        sampleSize: value.total,
      });
    }
  }

  return { metrics, patterns, suggestions };
}
