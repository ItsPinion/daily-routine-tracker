import { expect, test } from "@playwright/test";

test("routine builder remains usable at a mobile viewport", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile"), "Mobile project only");
  await page.goto("/routines");
  await expect(page.getByRole("heading", { name: /Design your defaults/ })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();

  await page.getByRole("button", { name: "New routine" }).click();
  await page.getByRole("button", { name: /Custom routine/ }).click();
  await page.getByLabel("Routine name").fill("Mobile routine");
  await page.getByRole("button", { name: "Create routine" }).click();

  await expect(page.getByRole("heading", { name: "Mobile routine" })).toBeVisible();
  await page.getByRole("button", { name: "Add first task" }).click();
  await page.getByLabel("Task title").fill("Mobile task");
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByText("Mobile task", { exact: true })).toBeVisible();
});
