export interface NotificationClickClients {
  matchAll: () => Promise<Array<{ focus: () => Promise<unknown>; navigate?: (url: string) => Promise<unknown> }>>;
  openWindow: (url: string) => Promise<unknown>;
}

export async function handleNotificationClick(
  data: unknown,
  close: () => void,
  clients: NotificationClickClients,
) {
  close();
  const target = notificationTarget(data);
  const windows = await clients.matchAll();
  const existing = windows[0];
  if (existing) {
    await existing.focus();
    if (existing.navigate) await existing.navigate(target);
    return "focused" as const;
  }
  await clients.openWindow(target);
  return "opened" as const;
}

export function notificationTarget(data: unknown): string {
  if (!data || typeof data !== "object" || !("url" in data) || typeof data.url !== "string") return "/";
  const url = data.url;
  if (!url.startsWith("/") || url.startsWith("//") || url.includes("\\")) return "/";
  return url;
}
