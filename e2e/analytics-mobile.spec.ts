import { expect, test } from "@playwright/test";

test("analytics remains navigable on mobile", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile"), "Mobile project only");

  await page.goto("/analytics");
  await expect(page.getByRole("heading", { name: /Understand the pattern/ })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
  await page.getByRole("button", { name: "monthly", exact: true }).click();
  await expect(page.getByText("Consistency calendar")).toBeVisible();
  await expect(page.getByText("Tracked time distribution")).toBeVisible();
});
