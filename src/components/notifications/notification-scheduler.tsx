"use client";

import { useEffect, useRef } from "react";
import { useAppData } from "@/hooks/use-app-data";
import { toLocalDateKey } from "@/lib/dates";
import type { AppData, ISODate } from "@/types";

interface ScheduledNotification {
  id: string; at: number; title: string; body: string; url: string; tag: string;
}
const DELIVERED_KEY = "daily-os:notifications:delivered";
const DAY_MS = 86_400_000;
const HORIZON_DAYS = 14;

function localDateTime(date: ISODate, time: string) {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  return new Date(year, month - 1, day, hour, minute, 0, 0);
}
function addMinutes(date: Date, minutes: number) {
  return new Date(date.getTime() + minutes * 60_000);
}
function buildSchedule(data: AppData, now: Date): ScheduledNotification[] {
  const preferences = data.settings.notifications;
  const start = now.getTime() - 60_000;
  const end = now.getTime() + HORIZON_DAYS * DAY_MS;
  const items: ScheduledNotification[] = [];
  const add = (item: ScheduledNotification) => {
    if (item.at > start && item.at <= end) items.push(item);
  };

  for (const plan of data.dailyPlans) {
    const instances = data.dailyTaskInstances
      .filter((instance) => plan.taskInstanceIds.includes(instance.id))
      .sort((a, b) =>
        (a.scheduledStartOverride ?? a.snapshot.scheduledStart ?? "99:99").localeCompare(
          b.scheduledStartOverride ?? b.snapshot.scheduledStart ?? "99:99",
        ),
      );
    const first = instances.find((instance) => instance.status === "pending");
    if (preferences.routineReminders && first) {
      const time = first.scheduledStartOverride ?? first.snapshot.scheduledStart;
      if (time) {
        const at = addMinutes(localDateTime(plan.date, time), -15);
        add({
          id: `routine:${plan.id}`, at: at.getTime(),
          title: `${plan.routineName ?? "Today's routine"} is coming up`,
          body: `Your first task, ${first.snapshot.title}, starts in about 15 minutes.`,
          url: "/", tag: `routine-${plan.date}`,
        });
      }
    }
  }

  if (preferences.taskReminders) {
    for (const instance of data.dailyTaskInstances) {
      if (instance.status !== "pending" || instance.rescheduledTo) continue;
      const time = instance.scheduledStartOverride ?? instance.snapshot.scheduledStart;
      if (!time) continue;
      const at = addMinutes(localDateTime(instance.date, time), -5);
      add({
        id: `task:${instance.id}:${time}`, at: at.getTime(),
        title: `Upcoming task: ${instance.snapshot.title}`,
        body: `Starts at ${time}. Open Daily OS to review your plan.`,
        url: "/timeline", tag: `task-${instance.id}`,
      });
    }
  }

  if (preferences.dailyPlanning) {
    for (let offset = 0; offset < HORIZON_DAYS; offset += 1) {
      const date = toLocalDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset));
      const at = localDateTime(date, preferences.dailyPlanningTime);
      add({
        id: `planning:${date}`, at: at.getTime(), title: "Plan your day",
        body: "Take a moment to review today's routine and priorities.",
        url: "/", tag: `planning-${date}`,
      });
    }
  }

  if (preferences.weeklyReview) {
    for (let offset = 0; offset < HORIZON_DAYS; offset += 1) {
      const dateObject = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
      if (dateObject.getDay() !== preferences.weeklyReviewDay) continue;
      const date = toLocalDateKey(dateObject);
      const at = localDateTime(date, preferences.weeklyReviewTime);
      add({
        id: `weekly-review:${date}`, at: at.getTime(),
        title: "Your weekly review is ready",
        body: "Review your progress and prepare for the week ahead.",
        url: "/weekly-review", tag: `weekly-review-${date}`,
      });
    }
  }
  return items.sort((a, b) => a.at - b.at);
}
function readDelivered() {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(DELIVERED_KEY) ?? "[]");
    return new Set<string>(Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []);
  } catch { return new Set<string>(); }
}
function rememberDelivered(id: string) {
  const delivered = readDelivered();
  delivered.add(id);
  localStorage.setItem(DELIVERED_KEY, JSON.stringify([...delivered].slice(-500)));
}
async function deliver(item: ScheduledNotification) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const options: NotificationOptions = {
    body: item.body, tag: item.tag, data: { url: item.url },
    icon: "/icons/icon-192.png", badge: "/icons/icon-192.png",
  };
  try {
    const registration = "serviceWorker" in navigator
      ? await navigator.serviceWorker.getRegistration() : undefined;
    if (registration?.showNotification) await registration.showNotification(item.title, options);
    else new Notification(item.title, options);
    rememberDelivered(item.id);
  } catch (error) { console.error("Unable to display scheduled notification", error); }
}

/** Local scheduling runs while the app is open; focus/visibility reconciliation catches up after suspension. */
export function NotificationScheduler() {
  const { data, status } = useAppData();
  const timers = useRef<Set<number>>(new Set());
  useEffect(() => {
    const clearTimers = () => {
      for (const timer of timers.current) window.clearTimeout(timer);
      timers.current.clear();
    };
    const reconcile = () => {
      clearTimers();
      if (status !== "ready" || !data || !("Notification" in window) || Notification.permission !== "granted") return;
      const delivered = readDelivered();
      const now = Date.now();
      for (const item of buildSchedule(data, new Date())) {
        if (delivered.has(item.id)) continue;
        const delay = item.at - now;
        if (delay <= 0) { void deliver(item); continue; }
        const timer = window.setTimeout(() => {
          timers.current.delete(timer);
          void deliver(item);
        }, Math.min(delay, 2_147_000_000));
        timers.current.add(timer);
      }
    };
    reconcile();
    const onResume = () => { if (document.visibilityState === "visible") reconcile(); };
    window.addEventListener("focus", onResume);
    window.addEventListener("daily-os:notification-permission", reconcile);
    document.addEventListener("visibilitychange", onResume);
    return () => {
      clearTimers();
      window.removeEventListener("focus", onResume);
      window.removeEventListener("daily-os:notification-permission", reconcile);
      document.removeEventListener("visibilitychange", onResume);
    };
  }, [data, status]);
  return null;
}
