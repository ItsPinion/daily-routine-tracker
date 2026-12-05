import { describe, expect, it, vi } from "vitest";
import { handleNotificationClick, notificationTarget } from "./click";

describe("notification click handling", () => {
  it("closes the notification, focuses an existing window, and navigates it", async () => {
    const close = vi.fn();
    const focus = vi.fn().mockResolvedValue(undefined);
    const navigate = vi.fn().mockResolvedValue(undefined);
    const clients = { matchAll: vi.fn().mockResolvedValue([{ focus, navigate }]), openWindow: vi.fn() };
    await expect(handleNotificationClick({ url: "/weekly-review" }, close, clients)).resolves.toBe("focused");
    expect(close).toHaveBeenCalledOnce();
    expect(focus).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith("/weekly-review");
    expect(clients.openWindow).not.toHaveBeenCalled();
  });

  it("opens the target when no application window exists", async () => {
    const clients = { matchAll: vi.fn().mockResolvedValue([]), openWindow: vi.fn().mockResolvedValue(undefined) };
    await expect(handleNotificationClick({ url: "/timeline" }, vi.fn(), clients)).resolves.toBe("opened");
    expect(clients.openWindow).toHaveBeenCalledWith("/timeline");
  });

  it("falls back to the home page for missing or unsafe targets", () => {
    expect(notificationTarget(null)).toBe("/");
    expect(notificationTarget({})).toBe("/");
    expect(notificationTarget({ url: "https://example.com" })).toBe("/");
    expect(notificationTarget({ url: "//example.com" })).toBe("/");
    expect(notificationTarget({ url: "/\\evil" })).toBe("/");
  });
});
