import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "./test";

function captureErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

async function createCustomRoutine(page: Page, name: string) {
  await page.goto("/routines");
  await page.getByRole("button", { name: "New routine" }).click();
  await page.getByRole("button", { name: /Custom routine/ }).click();
  await page.getByLabel("Routine name").fill(name);
  await page.getByRole("button", { name: "Create routine" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
}

test("exports, stages, merges, replaces, and explicitly clears local data", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");
  const errors = captureErrors(page);
  await page.goto("/data");
  await expect(page).toHaveTitle("Data Management · Daily OS");
  await expect(page.getByRole("link", { name: "Data" })).toHaveAttribute("aria-current", "page");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export data" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^routine-tracker-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const downloadPath = await download.path();
  expect(downloadPath).not.toBeNull();
  const backupText = await readFile(downloadPath!, "utf8");
  const backup = JSON.parse(backupText);
  expect(backup.application).toBe("daily-routine-tracker");
  expect(backup.data.schemaVersion).toBe(9);
  expect(backup.data.routines).toHaveLength(1);
  await expect(page.getByText("Backup ready", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Download again" })).toHaveAttribute("download", download.suggestedFilename());
  await page.getByRole("button", { name: "View JSON" }).click();
  await expect(page.getByRole("dialog").getByText("Backup JSON", { exact: true })).toBeVisible();
  await expect(page.getByRole("dialog").locator("textarea")).toContainText('"application": "daily-routine-tracker"');
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).first().click();

  await createCustomRoutine(page, "Merge survivor");
  await page.goto("/data");
  await page.locator("#backup-file").setInputFiles(downloadPath!);
  await expect(page.getByText("Validated backup", { exact: true })).toBeVisible();
  await expect(page.getByText(/matching IDs/).first()).toBeVisible();
  await page.getByRole("button", { name: "Merge data" }).click();
  await page.getByRole("button", { name: "Merge backup" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Operation complete" })).toContainText("Merged");

  let state = await page.evaluate(() => JSON.parse(localStorage.getItem("routine-tracker:data") ?? "null"));
  expect(state.routines.some((routine: { name: string }) => routine.name === "Merge survivor")).toBe(true);
  expect(state.routines.some((routine: { name: string }) => routine.name === "College day")).toBe(true);

  await createCustomRoutine(page, "Replace casualty");
  await page.goto("/data");
  await page.locator("#backup-file").setInputFiles(downloadPath!);
  await expect(page.getByText("Validated backup", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Replace data" }).click();
  await page.getByRole("button", { name: "Replace with backup" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Operation complete" })).toContainText("Restored");

  state = await page.evaluate(() => JSON.parse(localStorage.getItem("routine-tracker:data") ?? "null"));
  expect(state.routines.some((routine: { name: string }) => routine.name === "Merge survivor")).toBe(false);
  expect(state.routines.some((routine: { name: string }) => routine.name === "Replace casualty")).toBe(false);
  expect(state.routines).toHaveLength(1);

  await page.getByRole("button", { name: "Clear all data" }).click();
  const confirm = page.getByRole("button", { name: "Permanently clear active data" });
  await expect(confirm).toBeDisabled();
  await page.getByLabel("Clear data confirmation").fill("CLEAR ALL DATA");
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await expect(page.getByRole("status").filter({ hasText: "Operation complete" })).toContainText("recovery copy");

  state = await page.evaluate(() => ({
    data: JSON.parse(localStorage.getItem("routine-tracker:data") ?? "null"),
    recoveryKeys: Object.keys(localStorage).filter((key) => key.startsWith("routine-tracker:recovery:")),
  }));
  expect(state.data.routines).toEqual([]);
  expect(state.data.dailyTaskInstances).toEqual([]);
  expect(state.recoveryKeys.length).toBeGreaterThanOrEqual(1);
  expect(errors).toEqual([]);
});

test("rejects an invalid backup before offering import actions", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");
  await page.goto("/data");
  await page.locator("#backup-file").setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from("{not valid json"),
  });
  await expect(page.getByRole("alert").filter({ hasText: "Data operation stopped safely" })).toBeVisible();
  await expect(page.getByText("Validated backup", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Merge data" })).toHaveCount(0);
});
