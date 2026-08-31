import type { AppData, EntityCollectionName } from "@/types/domain";

export type StorageOrigin = "existing" | "created" | "seeded" | "migrated";
export type StorageStatus = "initializing" | "ready" | "corrupted" | "unavailable";

export interface StorageState {
  data: AppData | null;
  status: StorageStatus;
  origin: StorageOrigin | null;
  message: string | null;
  recoveryKey: string | null;
}

export type ImportMode = "merge" | "replace";

export interface ImportSummary {
  mode: ImportMode;
  importedCounts: Record<EntityCollectionName, number>;
  collisions: Record<EntityCollectionName, number>;
  migratedFrom: number | null;
}

export interface ExportEnvelope {
  application: "daily-routine-tracker";
  exportedAt: string;
  data: AppData;
}
