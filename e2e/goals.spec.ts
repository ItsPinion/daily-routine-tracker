import { expect, test, type Page } from "@playwright/test";

function captureErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("creates a linked goal and derives progress from task quantity", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");
  const errors = captureErrors(page);

  await page.goto("/goals");
  await expect(page).toHaveTitle("Goals · Daily OS");
  await expect(page.getByRole("link", { name: "Goals" }).first()).toHaveAttribute("aria-current", "page");
  await expect(page.getByText("Build a deep-work habit", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "New goal" }).click();
  await page.getByLabel("Goal name").fill("Solve 20 problems");
  await page.getByLabel("Target").fill("20");
  await page.getByRole("combobox", { name: "Unit" }).fill("problems");
  await page.getByLabel("Progress source").selectOption("linked_tasks");
  await page.getByLabel("Status").selectOption("in_progress");
  await page.getByRole("button", { name: "Create goal" }).click();
  await expect(page.getByText("Solve 20 problems", { exact: true })).toBeVisible();

  await page.goto("/routines");
  await page.getByRole("button", { name: "Edit DSA practice" }).click();
  await page.getByLabel("Goal").selectOption({ label: "Solve 20 problems" });
  await page.getByRole("button", { name: "Save task" }).click();

  await page.goto("/");
  await page.getByRole("button", { name: "Open DSA practice details" }).click();
  await page.getByLabel("Completed quantity").fill("13");
  await page.getByRole("button", { name: "Save progress" }).click();

  await page.goto("/goals");
  await expect(page.getByText(/13\s*\/\s*20 problems/)).toBeVisible();
  await expect(page.getByText("65% complete", { exact: true })).toBeVisible();
  await expect(page.getByText("+13 problems", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Edit Solve 20 problems" }).click();
  await page.getByLabel("Progress source").selectOption("combined");
  await page.getByLabel("Manual baseline").fill("2");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText(/15\s*\/\s*20 problems/)).toBeVisible();
  await expect(page.getByText("75% complete", { exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByText(/15\s*\/\s*20 problems/)).toBeVisible();
  const beforeDelete = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("routine-tracker:data") ?? "null"),
  );
  const goal = beforeDelete.goals.find(
    (candidate: { title: string }) => candidate.title === "Solve 20 problems",
  );
  expect(beforeDelete.schemaVersion).toBe(8);
  expect(goal.currentValue).toBe(15);

  await page.getByRole("button", { name: "Delete Solve 20 problems" }).click();
  await page.getByRole("button", { name: "Delete goal" }).click();
  await expect(page.getByText("Solve 20 problems", { exact: true })).toHaveCount(0);

  const afterDelete = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("routine-tracker:data") ?? "null"),
  );
  expect(afterDelete.routineTasks.some((task: { goalId: string | null }) => task.goalId === goal.id)).toBe(false);
  expect(afterDelete.dailyTaskInstances.some((instance: { snapshot: { goalId: string | null } }) => instance.snapshot.goalId === goal.id)).toBe(true);
  expect(errors).toEqual([]);
});
