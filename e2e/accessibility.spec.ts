import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./test";

const applicationRoutes = [
  "/",
  "/routines",
  "/timeline",
  "/analytics",
  "/analytics/planned-vs-actual",
  "/weekly-review",
  "/goals",
  "/projects",
  "/insights",
  "/experiments",
  "/data",
  "/settings",
  "/about",
  "/help",
  "/privacy",
] as const;

async function expectNoAxeViolations(page: import("@playwright/test").Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"])
    .analyze();

  const violations = results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    nodes: violation.nodes.map((node) => ({
      target: node.target.join(" "),
      html: node.html,
      summary: node.failureSummary,
    })),
  }));

  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
}

for (const route of applicationRoutes) {
  test(`${route} has no automatically detectable WCAG A/AA violations`, async ({ page }) => {
    await page.goto(route);
    await page.locator("main").waitFor();
    await expectNoAxeViolations(page);
  });
}

test("all routes retain WCAG A/AA contrast in dark mode", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "One dark-theme audit is sufficient");
  testInfo.setTimeout(120_000);

  await page.goto("/settings");
  await page.getByRole("button", { name: /Dark Always use the dark palette/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  for (const route of applicationRoutes) {
    await page.goto(route);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expectNoAxeViolations(page);
  }
});

test("skip link moves keyboard focus directly to the main workspace", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop keyboard navigation audit");

  await page.goto("/");
  await page.locator("h1").waitFor();
  const skipLink = page.getByRole("link", { name: "Skip to main content" });
  await skipLink.focus();
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();
});

test("mobile camera navigation auto-centers the current page and supports keyboard movement", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile"), "Mobile navigation only");

  await page.goto("/settings");
  await page.getByRole("heading", { name: /Make Daily OS yours/ }).waitFor();
  await page.getByRole("button", { name: /Dark Always use the dark palette/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto("/");
  await page.locator("h1").waitFor();

  const navigation = page.getByRole("navigation", { name: "Mobile navigation" });
  const today = navigation.getByRole("link", { name: "Today" });
  const timeline = navigation.getByRole("link", { name: "Timeline" });
  const goals = navigation.getByRole("link", { name: "Goals" });
  const settings = navigation.getByRole("link", { name: "Settings" });
  await expectNoAxeViolations(page);
  await expect(today).toHaveAttribute("aria-current", "page");
  await expect(today).toHaveAttribute("data-centered", "true");

  await today.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(timeline).toBeFocused();
  await expect(timeline).toHaveAttribute("data-centered", "true");
  await page.keyboard.press("ArrowRight");
  await expect(today).toBeFocused();
  await page.keyboard.press("End");
  await expect(settings).toBeFocused();
  await expect(settings).toHaveAttribute("data-centered", "true");
  await page.keyboard.press("Home");
  await expect(goals).toBeFocused();
  await expect(goals).toHaveAttribute("data-centered", "true");
  await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
});

test("all routes avoid horizontal page overflow at 320px", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "One narrow-viewport audit is sufficient");
  await page.setViewportSize({ width: 320, height: 800 });

  for (const route of applicationRoutes) {
    await page.goto(route);
    await page.locator("main").waitFor();
    for (const state of ["initial", "ready"] as const) {
      if (state === "ready") await page.locator("h1").waitFor();
      const dimensions = await page.evaluate(() => ({
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
      }));
      expect(
        dimensions.scrollWidth,
        `${route} (${state}) expands the page to ${dimensions.scrollWidth}px at a ${dimensions.clientWidth}px viewport`,
      ).toBeLessThanOrEqual(dimensions.clientWidth + 1);
    }
  }
});

test("active focus timer stays accessible at the narrow mobile boundary", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "One narrow-viewport timer audit is sufficient");
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/");
  await page.locator("h1").waitFor();
  await page.getByRole("button", { name: /Start (task|next)/ }).click();
  await expect(page.getByRole("complementary", { name: "Active focus timer" })).toBeVisible();
  await expectNoAxeViolations(page);

  const dimensions = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth + 1);
});

test("suggestion combobox supports complete keyboard selection", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "One keyboard interaction audit is sufficient");

  await page.goto("/routines");
  await page.getByRole("button", { name: "Add task" }).click();
  const category = page.getByRole("combobox", { name: "Category" });
  await category.focus();
  await expect(page.getByRole("listbox", { name: "task category suggestions" })).toBeVisible();
  await expectNoAxeViolations(page);

  await page.keyboard.press("Home");
  const firstOption = page.getByRole("option", { name: "Planning" });
  await expect(category).toHaveAttribute("aria-activedescendant", await firstOption.getAttribute("id") ?? "");
  await page.keyboard.press("Enter");

  await expect(category).toHaveValue("Planning");
  await expect(category).toBeFocused();
  await expect(page.getByRole("listbox", { name: "task category suggestions" })).toHaveCount(0);
});
