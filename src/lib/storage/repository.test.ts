import { describe, expect, it } from "vitest";
import type { Routine } from "@/types";
import type { StorageAdapter } from "./adapter";
import { STORAGE_KEY } from "./constants";
import { createEmptyData } from "./defaults";
import { StorageValidationError, StorageWriteProtectedError } from "./errors";
import { DataRepository } from "./repository";
import { createDemoData } from "./seed";

class MemoryStorageAdapter implements StorageAdapter {
  readonly entries = new Map<string, string>();

  getItem(key: string) {
    return this.entries.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    this.entries.set(key, value);
  }

  removeItem(key: string) {
    this.entries.delete(key);
  }
}

const fixedDate = new Date("2026-08-26T10:00:00.000Z");
const now = () => fixedDate;

function createRoutine(overrides: Partial<Routine> = {}): Routine {
  const timestamp = fixedDate.toISOString();
  return {
    id: "routine_test",
    name: "Test routine",
    description: "A test routine",
    dayType: "any",
    customDays: [],
    isActive: true,
    color: "#5b5bd6",
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  };
}

describe("DataRepository", () => {
  it("persists validated seed data and reloads it after a simulated refresh", () => {
    const adapter = new MemoryStorageAdapter();
    const firstSession = new DataRepository(adapter, now);

    const initial = firstSession.initialize(() => createDemoData(fixedDate));
    expect(initial.status).toBe("ready");
    expect(initial.origin).toBe("seeded");
    expect(initial.data?.routines).toHaveLength(1);
    expect(adapter.getItem(STORAGE_KEY)).not.toBeNull();

    const refreshedSession = new DataRepository(adapter, now);
    const reloaded = refreshedSession.initialize();
    expect(reloaded.status).toBe("ready");
    expect(reloaded.origin).toBe("existing");
    expect(reloaded.data).toEqual(initial.data);
  });

  it("supports typed upsert, read, update, and delete operations", () => {
    const adapter = new MemoryStorageAdapter();
    const repository = new DataRepository(adapter, now);
    repository.initialize();

    const routine = createRoutine();
    repository.upsert("routines", routine);
    expect(repository.getById("routines", routine.id)?.name).toBe("Test routine");

    repository.upsert("routines", { ...routine, name: "Updated routine" });
    expect(repository.getState().data?.routines).toHaveLength(1);
    expect(repository.getById("routines", routine.id)?.name).toBe("Updated routine");

    repository.remove("routines", routine.id);
    expect(repository.getById("routines", routine.id)).toBeNull();
  });

  it("validates a complete draft before writing and preserves the last valid copy", () => {
    const adapter = new MemoryStorageAdapter();
    const repository = new DataRepository(adapter, now);
    repository.initialize(() => createDemoData(fixedDate));
    const validRaw = adapter.getItem(STORAGE_KEY);

    expect(() =>
      repository.update((draft) => {
        draft.routines[0].name = "";
      }),
    ).toThrow(StorageValidationError);

    expect(adapter.getItem(STORAGE_KEY)).toBe(validRaw);
    expect(repository.getState().data?.routines[0].name).toBe("College day");
  });

  it("migrates an unversioned shape and retains a pre-migration recovery copy", () => {
    const adapter = new MemoryStorageAdapter();
    const current = createEmptyData(fixedDate);
    const { schemaVersion: _schemaVersion, ...legacy } = current;
    void _schemaVersion;
    adapter.setItem(STORAGE_KEY, JSON.stringify(legacy));

    const repository = new DataRepository(adapter, now);
    const state = repository.initialize();

    expect(state.status).toBe("ready");
    expect(state.origin).toBe("migrated");
    expect(state.data?.schemaVersion).toBe(8);
    expect(state.recoveryKey).toContain("routine-tracker:recovery:migration:");
    expect(adapter.getItem(state.recoveryKey!)).toBe(JSON.stringify(legacy));
  });

  it("quarantines corrupt data without overwriting it and protects future writes", () => {
    const adapter = new MemoryStorageAdapter();
    const corruptRaw = "{ definitely-not-json";
    adapter.setItem(STORAGE_KEY, corruptRaw);

    const repository = new DataRepository(adapter, now);
    const state = repository.initialize();

    expect(state.status).toBe("corrupted");
    expect(adapter.getItem(STORAGE_KEY)).toBe(corruptRaw);
    expect(state.recoveryKey).toContain("routine-tracker:recovery:corrupt:");
    expect(adapter.getItem(state.recoveryKey!)).toBe(corruptRaw);
    expect(() => repository.update(() => undefined)).toThrow(StorageWriteProtectedError);
  });

  it("validates imports and merges by stable id with collision reporting", () => {
    const adapter = new MemoryStorageAdapter();
    const repository = new DataRepository(adapter, now);
    repository.initialize(() => createDemoData(fixedDate));

    const incoming = createDemoData(fixedDate);
    incoming.projects.push({
      id: "project_second",
      name: "Second project",
      description: "Imported project",
      category: "Projects",
      status: "active",
      progressMode: "manual",
      manualProgress: 0,
      progress: 0,
      color: "#27856a",
      createdAt: fixedDate.toISOString(),
      updatedAt: fixedDate.toISOString(),
    });

    const summary = repository.importData(incoming, "merge");

    expect(summary.mode).toBe("merge");
    expect(summary.collisions.routines).toBe(1);
    expect(summary.importedCounts.projects).toBe(2);
    expect(repository.getById("projects", "project_second")?.name).toBe("Second project");
  });

  it("rejects an invalid import before changing the current data", () => {
    const adapter = new MemoryStorageAdapter();
    const repository = new DataRepository(adapter, now);
    repository.initialize(() => createDemoData(fixedDate));
    const original = adapter.getItem(STORAGE_KEY);

    expect(() => repository.importData({ schemaVersion: 1, routines: "bad" }, "replace")).toThrow(
      StorageValidationError,
    );
    expect(adapter.getItem(STORAGE_KEY)).toBe(original);
  });

  it("replaces current data only after validation and retains a pre-import recovery copy", () => {
    const adapter = new MemoryStorageAdapter();
    const repository = new DataRepository(adapter, now);
    repository.initialize(() => createDemoData(fixedDate));
    const original = adapter.getItem(STORAGE_KEY);
    const incoming = createEmptyData(fixedDate);
    const importedRoutine = createRoutine({ id: "routine_imported", name: "Imported routine" });
    incoming.routines.push(importedRoutine);
    incoming.settings.defaultRoutineId = importedRoutine.id;

    repository.importData(incoming, "replace");

    expect(repository.getById("routines", "routine_imported")?.name).toBe("Imported routine");
    expect(repository.getById("routines", "demo_college_day")).toBeNull();
    const recoveryKey = [...adapter.entries.keys()].find((key) =>
      key.includes("routine-tracker:recovery:pre-import:"),
    );
    expect(recoveryKey).toBeDefined();
    expect(adapter.getItem(recoveryKey!)).toBe(original);
  });

  it("clears the active document explicitly while retaining a recovery copy", () => {
    const adapter = new MemoryStorageAdapter();
    const repository = new DataRepository(adapter, now);
    repository.initialize(() => createDemoData(fixedDate));
    const original = adapter.getItem(STORAGE_KEY);

    repository.clearAllData();

    expect(repository.getState().data?.routines).toEqual([]);
    expect(repository.getState().data?.dailyTaskInstances).toEqual([]);
    const recoveryKey = [...adapter.entries.keys()].find((key) =>
      key.includes("routine-tracker:recovery:pre-clear:"),
    );
    expect(recoveryKey).toBeDefined();
    expect(adapter.getItem(recoveryKey!)).toBe(original);
  });

  it("exports a validated, self-identifying JSON envelope", () => {
    const adapter = new MemoryStorageAdapter();
    const repository = new DataRepository(adapter, now);
    repository.initialize();

    const exported = JSON.parse(repository.exportData()) as Record<string, unknown>;
    expect(exported.application).toBe("daily-routine-tracker");
    expect(exported.exportedAt).toBe(fixedDate.toISOString());
    expect(exported.data).toBeTypeOf("object");
    expect(() => repository.validateImport(exported)).not.toThrow();
  });
});
