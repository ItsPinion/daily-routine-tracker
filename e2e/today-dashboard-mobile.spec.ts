import { expect, test } from "@playwright/test";

test("Today dashboard exposes progress and quick actions on mobile", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile"), "Mobile project only");

  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Good (morning|afternoon|evening)/ })).toBeVisible();
  await expect(page.getByText("0 of 7 tasks complete")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();

  await page.getByRole("button", { name: "Complete Wake up & reset" }).click();
  await expect(page.getByText("1 of 7 tasks complete")).toBeVisible();
  await expect(page.getByText("Today", { exact: true }).last()).toBeVisible();
});
