import { describe, expect, it, vi } from "vitest";
import { deliverScheduledNotification, type DeliveryStore, type NotificationEnvironment } from "./delivery";
import type { ScheduledNotification } from "./schedule";

const item: ScheduledNotification = {
  id: "task:task-1:09:00", at: 1_800_000_000_000, title: "Upcoming task",
  body: "Starts soon", url: "/timeline", tag: "task-task-1",
};
function harness(permission: NotificationPermission | "unsupported" = "granted") {
  const delivered = new Set<string>();
  const store: DeliveryStore = { has: (id) => delivered.has(id), remember: (id) => { delivered.add(id); } };
  const show = vi.fn<NotificationEnvironment["show"]>().mockResolvedValue();
  const environment: NotificationEnvironment = { permission, show };
  return { store, environment, show, delivered };
}

describe("scheduled notification delivery", () => {
  it("does not attempt delivery without granted permission", async () => {
    const h = harness("default");
    await expect(deliverScheduledNotification(item, h.environment, h.store)).resolves.toBe("permission-required");
    expect(h.show).not.toHaveBeenCalled();
    expect(h.delivered.size).toBe(0);
  });

  it("delivers once and records the stable notification ID only after success", async () => {
    const h = harness();
    await expect(deliverScheduledNotification(item, h.environment, h.store)).resolves.toBe("delivered");
    expect(h.delivered.has(item.id)).toBe(true);
    await expect(deliverScheduledNotification(item, h.environment, h.store)).resolves.toBe("already-delivered");
    expect(h.show).toHaveBeenCalledTimes(1);
  });

  it("suppresses a simultaneous attempt while the first display is in flight", async () => {
    const h = harness();
    let finishDisplay!: () => void;
    h.show.mockImplementationOnce(() => new Promise<void>((resolve) => { finishDisplay = resolve; }));

    const firstAttempt = deliverScheduledNotification(item, h.environment, h.store);
    await Promise.resolve();
    await expect(deliverScheduledNotification(item, h.environment, h.store)).resolves.toBe("already-delivered");
    expect(h.show).toHaveBeenCalledTimes(1);
    expect(h.delivered.has(item.id)).toBe(false);

    finishDisplay();
    await expect(firstAttempt).resolves.toBe("delivered");
    expect(h.delivered.has(item.id)).toBe(true);
  });

  it("does not mark failed delivery as delivered so it can retry", async () => {
    const h = harness();
    h.show.mockRejectedValueOnce(new Error("display failed"));
    await expect(deliverScheduledNotification(item, h.environment, h.store)).resolves.toBe("failed");
    expect(h.delivered.has(item.id)).toBe(false);
    await expect(deliverScheduledNotification(item, h.environment, h.store)).resolves.toBe("delivered");
    expect(h.show).toHaveBeenCalledTimes(2);
  });

  it("treats unsupported permission as unavailable", async () => {
    const h = harness("unsupported");
    await expect(deliverScheduledNotification(item, h.environment, h.store)).resolves.toBe("permission-required");
  });
});
