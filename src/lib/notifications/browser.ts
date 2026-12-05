import type { ScheduledNotification } from "./schedule";
import type { NotificationEnvironment } from "./delivery";

export function createBrowserNotificationEnvironment(): NotificationEnvironment {
  if (!("Notification" in window)) {
    return { permission: "unsupported", show: async () => { throw new Error("Notifications are unsupported"); } };
  }
  return {
    permission: Notification.permission,
    show: async (item: ScheduledNotification) => {
      const options: NotificationOptions = {
        body: item.body, tag: item.tag, data: { url: item.url },
        icon: "/icons/icon-192.png", badge: "/icons/icon-192.png",
      };
      const registration = "serviceWorker" in navigator
        ? await navigator.serviceWorker.getRegistration() : undefined;
      if (registration?.showNotification) {
        await registration.showNotification(item.title, options);
      } else {
        const notification = new Notification(item.title, options);
        await new Promise<void>((resolve, reject) => {
          notification.addEventListener("show", () => resolve(), { once: true });
          notification.addEventListener("error", () => reject(new Error("Notification display failed")), { once: true });
        });
      }
    },
  };
}
