import { expect, test, type Page } from "@playwright/test";

function captureErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("tracks project progress, time, tasks, and activity from linked execution", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");
  const errors = captureErrors(page);

  await page.goto("/projects");
  await expect(page).toHaveTitle("Projects · Daily OS");
  await expect(page.getByRole("link", { name: "Projects" }).first()).toHaveAttribute("aria-current", "page");
  await expect(page.getByText("Portfolio refresh", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Project name").fill("AI Assistant");
  await page.getByRole("combobox", { name: "Category" }).fill("Coding");
  await page.getByLabel("Progress source").selectOption("task_completion");
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByText("AI Assistant", { exact: true })).toBeVisible();

  await page.goto("/routines");
  await page.getByRole("button", { name: "Edit Coding practice" }).click();
  await page.getByLabel("Project", { exact: true }).selectOption({ label: "AI Assistant" });
  await page.getByRole("button", { name: "Save task" }).click();

  await page.goto("/");
  await page.getByRole("button", { name: "Open Coding practice details" }).click();
  await page.getByLabel("Task progress percentage").fill("60");
  await page.getByLabel("Actual duration (minutes)").fill("90");
  await page.getByRole("button", { name: "Save progress" }).click();

  await page.goto("/projects");
  await expect(page.getByText("60%", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("1h 30m", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Coding practice", { exact: true }).first()).toBeVisible();

  await page.goto("/");
  await page.getByRole("button", { name: "Complete Coding practice" }).click();
  await page.goto("/projects");
  await expect(page.getByText("100%", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("1 / 1", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Edit AI Assistant" }).click();
  await page.getByLabel("Progress source").selectOption("manual");
  await page.getByLabel("Project progress (%)").fill("84");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("84%", { exact: true }).first()).toBeVisible();

  await page.reload();
  await expect(page.getByText("84%", { exact: true }).first()).toBeVisible();
  const beforeDelete = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("routine-tracker:data") ?? "null"),
  );
  const project = beforeDelete.projects.find(
    (candidate: { name: string }) => candidate.name === "AI Assistant",
  );
  expect(beforeDelete.schemaVersion).toBe(8);
  expect(project.progress).toBe(84);

  await page.getByRole("button", { name: "Delete AI Assistant" }).click();
  await page.getByRole("button", { name: "Delete project" }).click();
  await expect(page.getByText("AI Assistant", { exact: true })).toHaveCount(0);

  const afterDelete = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("routine-tracker:data") ?? "null"),
  );
  expect(afterDelete.routineTasks.some((task: { projectId: string | null }) => task.projectId === project.id)).toBe(false);
  expect(afterDelete.dailyTaskInstances.some((instance: { snapshot: { projectId: string | null } }) => instance.snapshot.projectId === project.id)).toBe(true);
  expect(errors).toEqual([]);
});
