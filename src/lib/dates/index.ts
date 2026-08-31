import type { ISODate, ISODateTime } from "@/types";

export function toLocalDateKey(date = new Date()): ISODate {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function toISODateTime(date = new Date()): ISODateTime {
  return date.toISOString();
}

export function formatLongDate(date = new Date(), locale?: string) {
  return new Intl.DateTimeFormat(locale, {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(date);
}

export function formatTime(date = new Date(), timeFormat: "12h" | "24h" = "12h") {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
    hour12: timeFormat === "12h",
  }).format(date);
}

export function parseLocalDateKey(date: ISODate) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

export function addDaysToDateKey(date: ISODate, days: number): ISODate {
  const parsed = parseLocalDateKey(date);
  parsed.setDate(parsed.getDate() + days);
  return toLocalDateKey(parsed);
}

export function formatDateKey(date: ISODate, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(undefined, options ?? {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(parseLocalDateKey(date));
}
