"use client";

import { useEffect, useRef } from "react";
import { useAppData } from "@/hooks/use-app-data";
import { createBrowserNotificationEnvironment } from "@/lib/notifications/browser";
import { deliverScheduledNotification } from "@/lib/notifications/delivery";
import { buildNotificationSchedule, DELIVERED_KEY } from "@/lib/notifications/schedule";
import { BrowserStorageAdapter } from "@/lib/storage/adapter";

const notificationStorage = new BrowserStorageAdapter();

function readDelivered() {
  try {
    const value: unknown = JSON.parse(notificationStorage.getItem(DELIVERED_KEY) ?? "[]");
    return new Set<string>(Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []);
  } catch { return new Set<string>(); }
}
function rememberDelivered(id: string) {
  const delivered = readDelivered();
  delivered.add(id);
  notificationStorage.setItem(DELIVERED_KEY, JSON.stringify([...delivered].slice(-500)));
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
      const environment = createBrowserNotificationEnvironment();
      if (status !== "ready" || !data || environment.permission !== "granted") return;
      const delivered = readDelivered();
      const now = Date.now();
      const store = { has: (id: string) => delivered.has(id), remember: (id: string) => { rememberDelivered(id); delivered.add(id); } };
      for (const item of buildNotificationSchedule(data, new Date())) {
        if (delivered.has(item.id)) continue;
        const delay = item.at - now;
        if (delay <= 0) { void deliverScheduledNotification(item, environment, store); continue; }
        const timer = window.setTimeout(() => {
          timers.current.delete(timer);
          void deliverScheduledNotification(item, environment, store);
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
