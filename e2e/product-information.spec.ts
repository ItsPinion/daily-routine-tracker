import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "./test";
import { APP_RELEASE_STATUS, APP_RELEASE_TITLE, APP_VERSION } from "../src/lib/app-info";

const emptySeed = JSON.parse(readFileSync(resolve(process.cwd(), "e2e/fixtures/empty-data.json"), "utf8"));

test("first-run Today state explains the core workflow", async ({ page }) => {
  await page.addInitScript((seed) => {
    (window as Window & { __DAILY_OS_TEST_SEED__?: unknown }).__DAILY_OS_TEST_SEED__ = seed;
  }, emptySeed);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Start with one routine" })).toBeVisible();
  await expect(page.getByText("1. Create")).toBeVisible();
  await expect(page.getByText("2. Schedule")).toBeVisible();
  await expect(page.getByText("3. Execute")).toBeVisible();
  await expect(page.getByRole("link", { name: /Create your first routine/ })).toHaveAttribute("href", "/routines");
  await expect(page.getByRole("link", { name: "Read the quick guide" })).toHaveAttribute("href", "/help");
});

test("About identifies the product version, release status, and project", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("heading", { name: "Daily OS." })).toBeVisible();
  await expect(page.getByText(`Daily OS ${APP_VERSION}`, { exact: true })).toBeVisible();
  await expect(page.getByText(`${APP_RELEASE_STATUS} release`, { exact: true })).toBeVisible();
  await expect(page.getByText(APP_RELEASE_TITLE)).toBeVisible();
  await expect(page.getByText("Designed and developed by ItsPinion")).toBeVisible();
});

test("Privacy explains local storage and data portability", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "Your data stays yours." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Where data is stored" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Export, import, and backups" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Data → Export" })).toHaveAttribute("href", "/data");
});

test("Help covers setup, installation, backup, and troubleshooting", async ({ page }) => {
  await page.goto("/help");
  await expect(page.getByRole("heading", { name: "A practical guide to Daily OS." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Set up your first routine" })).toBeVisible();
  await expect(page.locator("#install")).toBeVisible();
  await expect(page.locator("#backups")).toBeVisible();
  await expect(page.getByRole("link", { name: "Report a bug or request help" })).toHaveAttribute(
    "href",
    "https://github.com/ItsPinion/daily-routine-tracker/issues",
  );
});

test("Settings exposes product documentation and feedback", async ({ page }) => {
  await page.goto("/settings");
  const navigation = page.getByRole("navigation", { name: "Product information" });
  await expect(navigation.getByRole("link", { name: "About" })).toHaveAttribute("href", "/about");
  await expect(navigation.getByRole("link", { name: "Help and user guide" })).toHaveAttribute("href", "/help");
  await expect(navigation.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
  await expect(navigation.getByRole("link", { name: "Feedback / report a bug" })).toHaveAttribute(
    "href",
    "https://github.com/ItsPinion/daily-routine-tracker/issues",
  );
});
