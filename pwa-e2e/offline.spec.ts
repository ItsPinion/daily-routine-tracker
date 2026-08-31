import { expect, test, type Page } from "@playwright/test";

function captureErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("installs the application shell and supports clean offline startup and navigation", async ({ page, context }) => {
  const errors = captureErrors(page);
  const preloadedRoutes = new Set<string>();
  page.on("request", (request) => {
    if (request.headers()["x-daily-os-preload"] === "route") {
      preloadedRoutes.add(new URL(request.url()).pathname);
    }
  });
  await page.goto("/settings", { waitUntil: "domcontentloaded" });
  const loadingScreen = page.getByRole("status", { name: "Loading all Daily OS pages" });
  await expect(loadingScreen).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-routes-ready", "true", { timeout: 15_000 });
  await expect(loadingScreen).toHaveCount(0);
  await page.waitForLoadState("networkidle");
  expect([...preloadedRoutes].sort()).toEqual([
    "/",
    "/analytics",
    "/analytics/planned-vs-actual",
    "/data",
    "/experiments",
    "/goals",
    "/insights",
    "/projects",
    "/routines",
    "/settings",
    "/timeline",
    "/weekly-review",
  ]);

  const pwa = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    for (let index = 0; index < 50 && !navigator.serviceWorker.controller; index += 1) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    const cacheNames = await caches.keys();
    const shellName = cacheNames.find((name) => name.startsWith("daily-os-shell-"));
    const shell = shellName ? await caches.open(shellName) : null;
    const cachedRequests = shell ? await shell.keys() : [];
    const manifest = await fetch("/manifest.webmanifest").then((response) => response.json());
    return {
      registrationScope: registration.scope,
      controlled: Boolean(navigator.serviceWorker.controller),
      shellName,
      cachedEntries: cachedRequests.length,
      manifest,
    };
  });

  expect(pwa.controlled).toBe(true);
  expect(pwa.shellName).toMatch(/^daily-os-shell-/);
  expect(pwa.cachedEntries).toBeGreaterThan(40);
  expect(pwa.manifest.display).toBe("standalone");
  expect(pwa.manifest.start_url).toBe("/");
  expect(pwa.manifest.icons).toHaveLength(3);

  await page.evaluate(() => {
    (window as Window & { __dailyOsShellMarker?: string }).__dailyOsShellMarker = "preserved";
  });
  await page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: "Routines" }).click();
  await expect(page).toHaveURL(/\/routines$/);
  await expect(page.getByRole("heading", { name: /Design your defaults/ })).toBeVisible();
  await expect(page.getByRole("status", { name: "Loading all Daily OS pages" })).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => (window as Window & { __dailyOsShellMarker?: string }).__dailyOsShellMarker)).toBe("preserved");
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Make Daily OS yours/ })).toBeVisible();

  await context.setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: /Make Daily OS yours/ })).toBeVisible();

  await page.getByRole("link", { name: "Routines" }).first().click();
  await expect(page.getByRole("heading", { name: /Design your defaults/ })).toBeVisible();
  await page.getByRole("button", { name: "New routine" }).click();
  await page.getByRole("button", { name: /Custom routine/ }).click();
  await page.getByLabel("Routine name").fill("Offline-created routine");
  await page.getByRole("button", { name: "Create routine" }).click();
  await expect(page.getByRole("heading", { name: "Offline-created routine" })).toBeVisible();

  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByRole("button", { name: /Offline-created routine/ })).toBeVisible();
  await page.getByRole("link", { name: "Analytics" }).first().click();
  await expect(page.getByRole("heading", { name: /Understand the pattern/ })).toBeVisible();
  expect(errors).toEqual([]);
});
