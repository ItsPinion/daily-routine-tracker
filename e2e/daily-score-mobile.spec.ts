import { expect, test } from "@playwright/test";

test("daily score breakdown remains readable on mobile", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile"), "Mobile project only");

  await page.goto("/");
  await expect(page.getByText("Daily score", { exact: true })).toBeVisible();
  await expect(page.getByText("Task completion", { exact: true })).toBeVisible();
  await expect(page.getByText(/planning metric, not a judgment/i)).toBeVisible();
});
