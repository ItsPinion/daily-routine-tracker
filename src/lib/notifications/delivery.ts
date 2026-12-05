import type { ScheduledNotification } from "./schedule";

export interface NotificationEnvironment {
  permission: NotificationPermission | "unsupported";
  show: (item: ScheduledNotification) => Promise<void>;
}

export interface DeliveryStore {
  has: (id: string) => boolean;
  remember: (id: string) => void;
}

/** Coordinates concurrent calls in this JavaScript runtime without marking failures as delivered. */
const inFlightNotificationIds = new Set<string>();

export async function deliverScheduledNotification(
  item: ScheduledNotification,
  environment: NotificationEnvironment,
  store: DeliveryStore,
): Promise<"delivered" | "already-delivered" | "permission-required" | "failed"> {
  if (store.has(item.id) || inFlightNotificationIds.has(item.id)) return "already-delivered";
  if (environment.permission !== "granted") return "permission-required";

  // Reserve synchronously before the first await so focus/timer reconciliation cannot race.
  inFlightNotificationIds.add(item.id);
  try {
    await environment.show(item);
    store.remember(item.id);
    return "delivered";
  } catch {
    return "failed";
  } finally {
    inFlightNotificationIds.delete(item.id);
  }
}
