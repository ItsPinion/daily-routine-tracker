import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Mirrors the "@/*" path alias declared in tsconfig.json.
    alias: { "@": path.resolve(import.meta.dirname, "src") },
  },
  test: {
    // Unit tests only; e2e/ and pwa-e2e/ are Playwright suites.
    include: ["src/**/*.test.ts"],
  },
});
