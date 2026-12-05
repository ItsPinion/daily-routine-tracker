import type { ScheduledNotification } from "./schedule";

export interface NotificationEnvironment {
  permission: NotificationPermission | "unsupported";
  show: (item: ScheduledNotification) => Promise<void>;
}

export interface DeliveryStore {
  has: (id: string) => boolean;
  remember: (id: string) => void;
}

export async function deliverScheduledNotification(
  item: ScheduledNotification,
  environment: NotificationEnvironment,
  store: DeliveryStore,
): Promise<"delivered" | "already-delivered" | "permission-required" | "failed"> {
  if (store.has(item.id)) return "already-delivered";
  if (environment.permission !== "granted") return "permission-required";
  try {
    await environment.show(item);
    store.remember(item.id);
    return "delivered";
  } catch {
    return "failed";
  }
}
