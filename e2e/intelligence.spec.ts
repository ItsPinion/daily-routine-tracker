import { expect, test, type Page } from "@playwright/test";
import { createIntelligenceHistory } from "./fixtures/intelligence-history";

function captureErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("shows only evidence-supported routine intelligence", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");
  const errors = captureErrors(page);
  const history = createIntelligenceHistory();

  await page.goto("/routines");
  await page.waitForFunction(() => Boolean(localStorage.getItem("routine-tracker:data")));
  await page.evaluate((data) => {
    localStorage.setItem("routine-tracker:data", JSON.stringify(data));
  }, history);
  await page.goto("/insights");

  await expect(page).toHaveTitle("Insights · Daily OS");
  await expect(page.getByRole("link", { name: "Insights" }).first()).toHaveAttribute("aria-current", "page");
  await expect(page.getByText("Recorded fact", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Calculated metric", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Statistical pattern", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Suggestion", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("DSA practice: 1h 24m average", { exact: true })).toBeVisible();
  await expect(page.getByText("DSA practice: 1h 35m suggested block", { exact: true })).toBeVisible();
  await expect(page.getByText(/Coding practice is frequently left unfinished/)).toBeVisible();
  await expect(page.getByText(/DSA practice consistently runs longer/)).toBeVisible();
  await expect(page.getByText(/Tasks planned for 16:00–18:00 are often postponed/)).toBeVisible();
  await expect(page.getByText(/Lighter days have higher completion/)).toBeVisible();
  await expect(page.getByText("Consider planning fewer than 8 tasks", { exact: true })).toBeVisible();
  await expect(page.getByText(/No AI API or network request is used/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("shows readiness instead of patterns when no history exists", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");
  await page.goto("/insights");
  await expect(page.getByRole("heading", { name: "Patterns need repetition" })).toBeVisible();
  await expect(page.getByText(/Generate and execute daily plans/)).toBeVisible();
});
