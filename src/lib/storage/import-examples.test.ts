import { readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { DataRepository } from "./repository";
import type { StorageAdapter } from "./adapter";
import { UnsupportedSchemaVersionError } from "./errors";

class MemoryAdapter implements StorageAdapter {
  private values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}

const directory = resolve(process.cwd(), "examples/import");

describe("published import examples", () => {
  it("ships a large backup that passes the real repository validator", () => {
    const path = resolve(directory, "routine-tracker-backup-valid-large-v8.json");
    const repository = new DataRepository(new MemoryAdapter());
    const validated = repository.validateImport(readFileSync(path, "utf8"));

    expect(statSync(path).size).toBeGreaterThan(500_000);
    expect(validated.data.schemaVersion).toBe(8);
    expect(validated.data.dailyPlans).toHaveLength(60);
    expect(validated.data.dailyTaskInstances).toHaveLength(420);
    expect(validated.data.dailyLogs).toHaveLength(60);
  });

  it("ships syntactically valid JSON that is intentionally schema-invalid", () => {
    const path = resolve(directory, "routine-tracker-backup-invalid.json");
    const repository = new DataRepository(new MemoryAdapter());
    const raw = readFileSync(path, "utf8");

    expect(() => JSON.parse(raw)).not.toThrow();
    expect(() => repository.validateImport(raw)).toThrow(UnsupportedSchemaVersionError);
  });

  it("ships a machine-readable JSON Schema for raw and enveloped backups", () => {
    const path = resolve(directory, "routine-tracker-backup-schema-v8.json");
    const schema = JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;

    expect(schema.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
    expect(schema.oneOf).toBeInstanceOf(Array);
  });
});
