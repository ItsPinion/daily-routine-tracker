import { expect, test } from "@playwright/test";

test("daily timeline remains readable on mobile", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile"), "Mobile project only");

  await page.goto("/timeline");
  await expect(page.getByRole("heading", { name: /Plan beside reality/ })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
  await expect(page.getByText("Planned", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Actual / adjusted", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Task comparison")).toBeVisible();
});
