"use client";

import { useEffect, useRef } from "react";
import { useAppData } from "@/hooks/use-app-data";

import { buildNotificationSchedule, DELIVERED_KEY, type ScheduledNotification } from "@/lib/notifications/schedule";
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
      for (const item of buildNotificationSchedule(data, new Date())) {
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
