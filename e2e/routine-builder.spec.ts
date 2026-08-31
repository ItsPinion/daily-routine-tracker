import { expect, test, type Page } from "@playwright/test";

function failOnBrowserErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("creates, edits, reorders, persists, activates, and deletes routine data", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");
  const browserErrors = failOnBrowserErrors(page);
  await page.goto("/routines");
  await expect(page.getByRole("heading", { name: /Design your defaults/ })).toBeVisible();
  await expect(page.getByText("College day", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "New routine" }).click();
  await page.getByRole("button", { name: /Weekend reset/ }).click();
  await page.getByLabel("Routine name").fill("Weekend plan");
  await page.getByRole("button", { name: "Create routine" }).click();

  await expect(page.getByRole("heading", { name: "Weekend plan" })).toBeVisible();
  await expect(page.getByText("6 blocks")).toBeVisible();

  await page.getByRole("button", { name: "Add task" }).click();
  await page.getByLabel("Task title").fill("Meditation rounds");
  await page.getByRole("button", { name: "Show task category suggestions" }).click();
  await expect(page.getByRole("listbox", { name: "task category suggestions" })).toBeVisible();
  await page.getByRole("option", { name: "Wellbeing" }).click();
  await expect(page.getByRole("combobox", { name: "Category" })).toHaveValue("Wellbeing");
  await page.getByLabel("Tracking type").selectOption("quantity");
  await page.getByLabel("Target quantity").fill("12");
  await page.getByLabel("Unit").fill("rounds");
  await page.getByRole("button", { name: "Add task" }).click();

  await expect(page.getByText("Meditation rounds", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Move Meditation rounds earlier" }).click();

  const storedAfterCreate = await page.evaluate(() => {
    const raw = window.localStorage.getItem("routine-tracker:data");
    return raw ? JSON.parse(raw) : null;
  });
  const createdRoutine = storedAfterCreate.routines.find(
    (routine: { name: string }) => routine.name === "Weekend plan",
  );
  const createdTasks = storedAfterCreate.routineTasks
    .filter((task: { routineId: string }) => task.routineId === createdRoutine.id)
    .sort((a: { order: number }, b: { order: number }) => a.order - b.order);
  expect(createdTasks).toHaveLength(7);
  expect(createdTasks.at(-2).title).toBe("Meditation rounds");
  expect(createdTasks.at(-2).targetValue).toBe(12);

  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Routine name").fill("Weekend plan v2");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: "Weekend plan v2" })).toBeVisible();

  await page.getByRole("switch", { name: "Deactivate Weekend plan v2" }).click();
  await expect(page.getByText("Inactive", { exact: true })).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: /Weekend plan v2/ }).click();
  await expect(page.getByRole("heading", { name: "Weekend plan v2" })).toBeVisible();
  await expect(page.getByText("Meditation rounds", { exact: true })).toBeVisible();
  await expect(page.getByText("Inactive", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Delete routine" }).click();
  await page.getByRole("button", { name: "Delete routine", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Weekend plan v2" })).toHaveCount(0);

  const routineStillStored = await page.evaluate(() => {
    const raw = window.localStorage.getItem("routine-tracker:data");
    const data = raw ? JSON.parse(raw) : null;
    return data.routines.some((routine: { name: string }) => routine.name === "Weekend plan v2");
  });
  expect(routineStillStored).toBe(false);
  expect(browserErrors).toEqual([]);
});
