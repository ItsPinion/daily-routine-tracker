import { expect, test, type Page } from "@playwright/test";

function captureErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("compares planned, adjusted, and recorded execution on the daily timeline", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");
  const errors = captureErrors(page);

  await page.goto("/");
  await page.getByRole("button", { name: "Complete Wake up & reset" }).click();
  await page.getByRole("button", { name: "Open DSA practice details" }).click();
  await page.getByRole("button", { name: "Postpone" }).click();
  await page.getByLabel("New start").fill("23:00");
  await page.getByLabel("New end").fill("23:30");
  await page.getByRole("button", { name: "Postpone task" }).click();

  await page.getByRole("link", { name: "Timeline" }).first().click();
  await expect(page).toHaveTitle("Timeline · Daily OS");
  await expect(page.getByRole("heading", { name: /Plan beside reality/ })).toBeVisible();
  await expect(page.getByText("Original plan", { exact: true })).toBeVisible();
  await expect(page.getByText("Actual / adjusted", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Adjusted to 23:00–23:30").first()).toBeVisible();
  await expect(page.getByText("Completion recorded").first()).toBeVisible();
  const changesSummary = page.getByText("Schedule changes").locator("..");
  await expect(changesSummary.getByText("1", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Previous day" }).click();
  await expect(page.getByRole("heading", { name: "No timeline for this date" })).toBeVisible();
  await page.getByRole("button", { name: "Return to today" }).first().click();
  await expect(page.getByText("Chronological view")).toBeVisible();
  expect(errors).toEqual([]);
});
