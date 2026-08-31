import { z } from "zod";
import type {
  AppData,
  EntityCollectionMap,
  EntityCollectionName,
  ExportEnvelope,
  ImportMode,
  ImportSummary,
  StorageState,
} from "@/types";
import type { StorageAdapter } from "./adapter";
import {
  APPLICATION_ID,
  CURRENT_SCHEMA_VERSION,
  RECOVERY_KEY_PREFIX,
  STORAGE_KEY,
} from "./constants";
import { createEmptyData } from "./defaults";
import { StorageValidationError, StorageWriteProtectedError } from "./errors";
import { migrateToCurrent } from "./migrations";
import { appDataSchema, exportEnvelopeSchema } from "./schema";

const ENTITY_COLLECTIONS = [
  "routines",
  "routineTasks",
  "routineVersions",
  "dailyPlans",
  "dailyTaskInstances",
  "dailyLogs",
  "projects",
  "goals",
] as const satisfies readonly EntityCollectionName[];

type Listener = (state: StorageState) => void;
type SeedFactory = () => AppData;

function parseJson(raw: string) {
  try {
    return JSON.parse(raw) as unknown;
  } catch (error) {
    throw new StorageValidationError("Stored data is not valid JSON.", { cause: error });
  }
}

function describeValidationError(error: z.ZodError) {
  const firstIssue = error.issues[0];
  const location = firstIssue?.path.length ? ` at ${firstIssue.path.join(".")}` : "";
  return `Stored data failed validation${location}: ${firstIssue?.message ?? "unknown validation error"}`;
}

function validateData(candidate: unknown): AppData {
  const result = appDataSchema.safeParse(candidate);
  if (!result.success) {
    throw new StorageValidationError(describeValidationError(result.error), { cause: result.error });
  }
  return result.data;
}

function createCountRecord(): Record<EntityCollectionName, number> {
  return {
    routines: 0,
    routineTasks: 0,
    routineVersions: 0,
    dailyPlans: 0,
    dailyTaskInstances: 0,
    dailyLogs: 0,
    projects: 0,
    goals: 0,
  };
}

export class DataRepository {
  private state: StorageState = {
    data: null,
    status: "initializing",
    origin: null,
    message: null,
    recoveryKey: null,
  };

  private readonly listeners = new Set<Listener>();

  constructor(
    private readonly adapter: StorageAdapter,
    private readonly now: () => Date = () => new Date(),
  ) {}

  getState() {
    return this.state;
  }

  subscribe(listener: Listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private publish(nextState: StorageState) {
    this.state = nextState;
    this.listeners.forEach((listener) => listener(this.state));
  }

  private persist(data: AppData) {
    const validated = validateData(data);
    this.adapter.setItem(STORAGE_KEY, JSON.stringify(validated));
    return validated;
  }

  private backupRaw(raw: string, reason: "corrupt" | "migration" | "pre-import" | "pre-clear") {
    const key = `${RECOVERY_KEY_PREFIX}:${reason}:${this.now().toISOString()}`;
    this.adapter.setItem(key, raw);
    return key;
  }

  initialize(seedFactory?: SeedFactory) {
    if (this.state.status !== "initializing") {
      const needsHotUpgrade =
        this.state.status === "ready" &&
        this.state.data !== null &&
        this.state.data.schemaVersion !== CURRENT_SCHEMA_VERSION;
      if (!needsHotUpgrade) return this.state;
      this.state = { ...this.state, status: "initializing" };
    }

    try {
      const raw = this.adapter.getItem(STORAGE_KEY);

      if (raw === null) {
        const initialData = validateData(seedFactory ? seedFactory() : createEmptyData(this.now()));
        const persisted = this.persist(initialData);
        this.publish({
          data: persisted,
          status: "ready",
          origin: seedFactory ? "seeded" : "created",
          message: null,
          recoveryKey: null,
        });
        return this.state;
      }

      try {
        const parsed = parseJson(raw);
        const migration = migrateToCurrent(parsed, this.now());
        const data = validateData(migration.candidate);
        let recoveryKey: string | null = null;

        if (migration.migratedFrom !== null) {
          recoveryKey = this.backupRaw(raw, "migration");
          this.persist(data);
        }

        this.publish({
          data,
          status: "ready",
          origin: migration.migratedFrom === null ? "existing" : "migrated",
          message:
            migration.migratedFrom === null
              ? null
              : `Data was safely upgraded from schema version ${migration.migratedFrom}.`,
          recoveryKey,
        });
      } catch (error) {
        let recoveryKey: string | null = null;
        try {
          recoveryKey = this.backupRaw(raw, "corrupt");
        } catch {
          // The original main key is intentionally left untouched when recovery storage fails.
        }

        this.publish({
          data: createEmptyData(this.now()),
          status: "corrupted",
          origin: null,
          message:
            error instanceof Error
              ? `${error.message} No changes will be saved until you restore or reset the data.`
              : "Stored data could not be read. No changes will be saved until you restore or reset it.",
          recoveryKey,
        });
      }
    } catch (error) {
      this.publish({
        data: createEmptyData(this.now()),
        status: "unavailable",
        origin: null,
        message:
          error instanceof Error
            ? `Local browser storage is unavailable: ${error.message}`
            : "Local browser storage is unavailable.",
        recoveryKey: null,
      });
    }

    return this.state;
  }

  private assertWritable() {
    if (this.state.status !== "ready" || !this.state.data) {
      throw new StorageWriteProtectedError();
    }
    return this.state.data;
  }

  update(mutator: (draft: AppData) => void) {
    const current = this.assertWritable();
    const draft = structuredClone(current);
    mutator(draft);
    draft.meta.updatedAt = this.now().toISOString();
    const data = this.persist(draft);
    this.publish({ ...this.state, data, message: null });
    return data;
  }

  getById<C extends EntityCollectionName>(collection: C, id: string): EntityCollectionMap[C] | null {
    const data = this.state.data;
    if (!data) return null;
    const items = data[collection] as EntityCollectionMap[C][];
    return items.find((item) => item.id === id) ?? null;
  }

  upsert<C extends EntityCollectionName>(collection: C, item: EntityCollectionMap[C]) {
    return this.update((draft) => {
      const items = draft[collection] as EntityCollectionMap[C][];
      const existingIndex = items.findIndex((candidate) => candidate.id === item.id);
      if (existingIndex >= 0) items[existingIndex] = item;
      else items.push(item);
    });
  }

  remove<C extends EntityCollectionName>(collection: C, id: string) {
    return this.update((draft) => {
      const items = draft[collection] as EntityCollectionMap[C][];
      const index = items.findIndex((candidate) => candidate.id === id);
      if (index >= 0) items.splice(index, 1);
    });
  }

  exportData() {
    const exportedAt = this.now().toISOString();
    const data = this.update((draft) => {
      draft.meta.lastExportedAt = exportedAt;
    });
    const envelope: ExportEnvelope = {
      application: APPLICATION_ID,
      exportedAt,
      data,
    };
    return JSON.stringify(envelope, null, 2);
  }

  validateImport(payload: string | unknown) {
    const parsed = typeof payload === "string" ? parseJson(payload) : payload;
    const envelopeResult = exportEnvelopeSchema.safeParse(parsed);
    const candidate = envelopeResult.success ? envelopeResult.data.data : parsed;
    const migration = migrateToCurrent(candidate, this.now());

    return {
      data: validateData(migration.candidate),
      migratedFrom: migration.migratedFrom,
    };
  }

  importData(payload: string | unknown, mode: ImportMode): ImportSummary {
    const incoming = this.validateImport(payload);
    const importedCounts = createCountRecord();
    const collisions = createCountRecord();

    for (const collection of ENTITY_COLLECTIONS) {
      importedCounts[collection] = incoming.data[collection].length;
    }

    const currentRaw = this.adapter.getItem(STORAGE_KEY);
    if (currentRaw !== null) this.backupRaw(currentRaw, "pre-import");

    let nextData: AppData;
    if (mode === "replace") {
      nextData = structuredClone(incoming.data);
      nextData.meta.updatedAt = this.now().toISOString();
    } else {
      const current = this.assertWritable();
      nextData = structuredClone(current);

      for (const collection of ENTITY_COLLECTIONS) {
        const existingItems = nextData[collection] as Array<{ id: string }>;
        const incomingItems = incoming.data[collection] as Array<{ id: string }>;
        const merged = new Map(existingItems.map((item) => [item.id, item]));

        for (const item of incomingItems) {
          if (merged.has(item.id)) collisions[collection] += 1;
          merged.set(item.id, item);
        }

        (nextData[collection] as Array<{ id: string }>) = [...merged.values()];
      }
      nextData.meta.updatedAt = this.now().toISOString();
    }

    const data = this.persist(nextData);
    this.publish({
      data,
      status: "ready",
      origin: "existing",
      message: `Backup ${mode === "merge" ? "merged" : "restored"} successfully.`,
      recoveryKey: null,
    });

    return {
      mode,
      importedCounts,
      collisions,
      migratedFrom: incoming.migratedFrom,
    };
  }

  clearAllData() {
    const currentRaw = this.adapter.getItem(STORAGE_KEY);
    const recoveryKey = currentRaw ? this.backupRaw(currentRaw, "pre-clear") : null;
    const data = this.persist(createEmptyData(this.now()));
    this.publish({
      data,
      status: "ready",
      origin: "created",
      message: "Local data was cleared. A recovery copy was retained.",
      recoveryKey,
    });
    return data;
  }

  resetAfterCorruption(replacement = createEmptyData(this.now())) {
    const data = this.persist(replacement);
    this.publish({
      data,
      status: "ready",
      origin: "created",
      message: "Storage was reset explicitly.",
      recoveryKey: this.state.recoveryKey,
    });
    return data;
  }

  getApproximateUsage() {
    const raw = this.adapter.getItem(STORAGE_KEY) ?? "";
    return new TextEncoder().encode(raw).byteLength;
  }
}
