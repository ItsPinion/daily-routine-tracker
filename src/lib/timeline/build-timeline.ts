import {
  getEffectiveActualDuration,
  getEffectiveScheduledEnd,
  getEffectiveScheduledStart,
} from "@/lib/daily";
import type { AppData, DailyTaskInstance, ISODate } from "@/types";

export type TimelineActualKind = "recorded" | "adjusted" | "status" | "none";

export interface TimelineEntry {
  instance: DailyTaskInstance;
  plannedStart: number | null;
  plannedEnd: number | null;
  effectiveStart: number | null;
  effectiveEnd: number | null;
  actualStart: number | null;
  actualEnd: number | null;
  actualDuration: number;
  scheduleChanged: boolean;
  actualKind: TimelineActualKind;
  actualLabel: string;
}

export interface DailyTimelineModel {
  date: ISODate;
  planName: string | null;
  entries: TimelineEntry[];
  unscheduled: TimelineEntry[];
  startMinute: number;
  endMinute: number;
  plannedMinutes: number;
  actualMinutes: number;
  completedCount: number;
  missedCount: number;
  changedCount: number;
}

export function timeToMinutes(time: string | null) {
  if (!time) return null;
  const [hours, minutes] = time.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  return hours * 60 + minutes;
}

export function timestampToLocalMinutes(timestamp: string | null) {
  if (!timestamp) return null;
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return null;
  return date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
}

export function minutesToTime(minutes: number | null) {
  if (minutes === null) return "—";
  const normalized = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(normalized / 60)).padStart(2, "0")}:${String(normalized % 60).padStart(2, "0")}`;
}

function endMinute(start: number | null, explicitEnd: number | null, duration: number | null) {
  if (explicitEnd !== null) return start !== null && explicitEnd < start ? explicitEnd + 1440 : explicitEnd;
  if (start !== null && duration !== null) return start + duration;
  return null;
}

function actualPresentation(
  instance: DailyTaskInstance,
  actualStart: number | null,
  actualDuration: number,
  scheduleChanged: boolean,
  effectiveStart: number | null,
  effectiveEnd: number | null,
) {
  if (actualStart !== null || actualDuration > 0) {
    return {
      kind: "recorded" as const,
      label: actualDuration > 0 ? `${Math.round(actualDuration)}m recorded` : "Completion recorded",
    };
  }
  if (scheduleChanged && !["completed", "skipped", "missed", "rescheduled"].includes(instance.status)) {
    return {
      kind: "adjusted" as const,
      label: `Adjusted to ${minutesToTime(effectiveStart)}${effectiveEnd !== null ? `–${minutesToTime(effectiveEnd)}` : ""}`,
    };
  }
  if (instance.status === "missed") return { kind: "status" as const, label: "Missed" };
  if (instance.status === "skipped") return { kind: "status" as const, label: "Skipped" };
  if (instance.status === "rescheduled") {
    return { kind: "status" as const, label: `Moved to ${instance.rescheduledTo}` };
  }
  return { kind: "none" as const, label: "Not started" };
}

function buildEntry(instance: DailyTaskInstance, now: Date): TimelineEntry {
  const plannedStart = timeToMinutes(instance.snapshot.scheduledStart);
  const plannedEnd = endMinute(
    plannedStart,
    timeToMinutes(instance.snapshot.scheduledEnd),
    instance.snapshot.estimatedDuration,
  );
  const effectiveStart = timeToMinutes(getEffectiveScheduledStart(instance));
  const effectiveEnd = endMinute(
    effectiveStart,
    timeToMinutes(getEffectiveScheduledEnd(instance)),
    instance.snapshot.estimatedDuration,
  );
  const recordedStart = timestampToLocalMinutes(instance.startedAt);
  const actualDuration = getEffectiveActualDuration(instance, now);
  const actualStart = recordedStart ?? (actualDuration > 0 ? effectiveStart : null);
  const completedAt = timestampToLocalMinutes(instance.completedAt);
  const actualEnd =
    completedAt ?? (actualStart !== null ? actualStart + Math.max(actualDuration, 1) : null);
  const scheduleChanged =
    instance.scheduledStartOverride !== null || instance.scheduledEndOverride !== null;
  const presentation = actualPresentation(
    instance,
    actualStart,
    actualDuration,
    scheduleChanged,
    effectiveStart,
    effectiveEnd,
  );

  return {
    instance,
    plannedStart,
    plannedEnd,
    effectiveStart,
    effectiveEnd,
    actualStart,
    actualEnd,
    actualDuration,
    scheduleChanged,
    actualKind: presentation.kind,
    actualLabel: presentation.label,
  };
}

export function buildDailyTimeline(
  data: AppData,
  date: ISODate,
  now = new Date(),
): DailyTimelineModel | null {
  const plan = data.dailyPlans.find((candidate) => candidate.date === date);
  if (!plan) return null;

  const instanceMap = new Map(data.dailyTaskInstances.map((instance) => [instance.id, instance]));
  const allEntries = plan.taskInstanceIds
    .map((id) => instanceMap.get(id))
    .filter((instance): instance is DailyTaskInstance => Boolean(instance))
    .map((instance) => buildEntry(instance, now));
  const entries = allEntries
    .filter((entry) => entry.plannedStart !== null || entry.effectiveStart !== null || entry.actualStart !== null)
    .sort((left, right) =>
      (left.plannedStart ?? left.effectiveStart ?? left.actualStart ?? 1440) -
      (right.plannedStart ?? right.effectiveStart ?? right.actualStart ?? 1440),
    );
  const unscheduled = allEntries.filter(
    (entry) => entry.plannedStart === null && entry.effectiveStart === null && entry.actualStart === null,
  );
  const timeValues = entries.flatMap((entry) =>
    [entry.plannedStart, entry.plannedEnd, entry.effectiveStart, entry.effectiveEnd, entry.actualStart, entry.actualEnd]
      .filter((value): value is number => value !== null),
  );
  const earliest = timeValues.length ? Math.min(...timeValues) : 8 * 60;
  const latest = timeValues.length ? Math.max(...timeValues) : 18 * 60;
  const startMinute = Math.max(0, Math.floor((earliest - 45) / 60) * 60);
  const naturalEnd = Math.ceil((latest + 45) / 60) * 60;
  const endMinuteValue = Math.min(26 * 60, Math.max(naturalEnd, startMinute + 6 * 60));

  return {
    date,
    planName: plan.routineName,
    entries,
    unscheduled,
    startMinute,
    endMinute: endMinuteValue,
    plannedMinutes: allEntries.reduce(
      (sum, entry) => sum + (entry.instance.snapshot.estimatedDuration ?? 0),
      0,
    ),
    actualMinutes: allEntries.reduce((sum, entry) => sum + entry.actualDuration, 0),
    completedCount: allEntries.filter((entry) => entry.instance.status === "completed").length,
    missedCount: allEntries.filter((entry) => entry.instance.status === "missed").length,
    changedCount: allEntries.filter(
      (entry) => entry.scheduleChanged || entry.instance.status === "rescheduled",
    ).length,
  };
}
