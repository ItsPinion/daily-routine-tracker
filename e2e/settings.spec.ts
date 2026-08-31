import { expect, test, type Page } from "@playwright/test";

function captureErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("persists appearance, planning, time, and notification settings", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");
  const errors = captureErrors(page);
  await page.goto("/settings");

  await expect(page).toHaveTitle("Settings · Daily OS");
  await expect(page.getByRole("link", { name: "Settings" })).toHaveAttribute("aria-current", "page");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.getByRole("button", { name: /System Follow this device/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  await page.getByRole("button", { name: /Dark Always use the dark palette/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByLabel("Default routine").selectOption({ label: "College day" });
  await page.getByRole("button", { name: "Sunday", exact: true }).click();
  await page.getByRole("button", { name: "24-hour", exact: true }).click();
  await page.getByRole("switch", { name: "Task reminders" }).click();
  await page.getByRole("switch", { name: "Daily review reminder" }).click();

  let settings = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("routine-tracker:data") ?? "null").settings,
  );
  expect(settings).toMatchObject({
    theme: "dark",
    defaultRoutineId: "demo_college_day",
    weekStartsOn: 0,
    timeFormat: "24h",
    notifications: { taskReminders: true, dailyReview: true },
  });

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", { name: /Dark Always use the dark palette/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Sunday", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "24-hour", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("switch", { name: "Task reminders" })).toBeChecked();
  await expect(page.getByText("Daily OS 0.18.0", { exact: true })).toBeVisible();
  await expect(page.getByText("No cloud connection", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Export data" })).toHaveAttribute("href", "/data#export");
  await expect(page.getByRole("link", { name: "Import data" })).toHaveAttribute("href", "/data#import");
  await expect(page.getByRole("link", { name: "Clear data" })).toHaveAttribute("href", "/data#clear");

  settings = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("routine-tracker:data") ?? "null").settings,
  );
  expect(settings.theme).toBe("dark");
  expect(errors).toEqual([]);
});
