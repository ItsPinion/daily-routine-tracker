import type { AppData, ISODate, Routine, RoutineTask } from "@/types";

function parseDateKey(date: ISODate) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function differenceInDays(left: ISODate, right: ISODate) {
  return Math.floor((parseDateKey(left).getTime() - parseDateKey(right).getTime()) / 86_400_000);
}

function startOfWeek(date: ISODate) {
  const parsed = parseDateKey(date);
  parsed.setUTCDate(parsed.getUTCDate() - parsed.getUTCDay());
  return parsed;
}

function differenceInWeeks(left: ISODate, right: ISODate) {
  return Math.floor((startOfWeek(left).getTime() - startOfWeek(right).getTime()) / (7 * 86_400_000));
}

export function dayOfWeek(date: ISODate) {
  return parseDateKey(date).getUTCDay();
}

export function isRoutineScheduledForDate(routine: Routine, date: ISODate) {
  const day = dayOfWeek(date);
  if (routine.dayType === "any") return true;
  if (routine.dayType === "weekday") return day >= 1 && day <= 5;
  if (routine.dayType === "weekend") return day === 0 || day === 6;
  return routine.customDays.includes(day);
}

export function isTaskScheduledForDate(task: RoutineTask, date: ISODate) {
  if (!task.isRecurring || !task.recurrence) return true;
  const rule = task.recurrence;
  if (date < rule.startDate || (rule.endDate && date > rule.endDate)) return false;

  if (rule.frequency === "daily") {
    return differenceInDays(date, rule.startDate) % rule.interval === 0;
  }

  return (
    rule.daysOfWeek.includes(dayOfWeek(date)) &&
    differenceInWeeks(date, rule.startDate) % rule.interval === 0
  );
}

export function selectRoutineForDate(data: AppData, date: ISODate) {
  const defaultRoutine = data.routines.find(
    (routine) => routine.id === data.settings.defaultRoutineId,
  );
  if (
    defaultRoutine?.isActive &&
    isRoutineScheduledForDate(defaultRoutine, date)
  ) {
    return defaultRoutine;
  }

  return (
    data.routines.find(
      (routine) => routine.isActive && isRoutineScheduledForDate(routine, date),
    ) ?? null
  );
}
