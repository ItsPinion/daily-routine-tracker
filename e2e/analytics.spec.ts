import { expect, test, type Page } from "@playwright/test";

function captureErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("shows daily, weekly, and monthly analytics from persisted records", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");
  const errors = captureErrors(page);

  await page.goto("/analytics");
  await expect(page).toHaveTitle("Analytics · Daily OS");
  await expect(page.getByRole("link", { name: "Analytics" }).first()).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: /Understand the pattern/ })).toBeVisible();
  await expect(page.getByText("Planned vs actual by category")).toBeVisible();
  await expect(page.locator(".recharts-wrapper").first()).toBeVisible();

  await page.getByRole("button", { name: "weekly", exact: true }).click();
  await expect(page.getByText("Week progression")).toBeVisible();
  await expect(page.getByText("Needs at least 2 recorded days").first()).toBeVisible();

  await page.getByRole("button", { name: "monthly", exact: true }).click();
  await expect(page.getByText("Completion trend")).toBeVisible();
  await expect(page.getByText("Consistency calendar")).toBeVisible();
  await expect(page.getByText("Goal progress")).toBeVisible();

  await page.getByRole("button", { name: "daily", exact: true }).click();
  await page.getByRole("button", { name: "Previous period" }).click();
  await expect(page.getByText(/No recorded plan for/)).toBeVisible();
  expect(errors).toEqual([]);
});
