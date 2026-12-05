"use client";

import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import {
  browserDataRepository,
  createDemoData,
  type DataRepository,
} from "@/lib/storage";
import type { AppData, StorageState } from "@/types";

export interface StorageContextValue extends StorageState {
  approximateUsage: number;
  updateData: (mutator: (draft: AppData) => void) => void;
  repository: DataRepository;
}

const INITIAL_STATE: StorageState = {
  data: null,
  status: "initializing",
  origin: null,
  message: null,
  recoveryKey: null,
};

export const StorageContext = createContext<StorageContextValue | null>(null);

export function StorageProvider({ children }: { children: React.ReactNode }) {
  const [storageState, setStorageState] = useState<StorageState>(INITIAL_STATE);
  const [approximateUsage, setApproximateUsage] = useState(0);

  useEffect(() => {
    const syncState = (state: StorageState) => {
      setStorageState(state);
      try {
        setApproximateUsage(browserDataRepository.getApproximateUsage());
      } catch {
        setApproximateUsage(0);
      }
    };

    const unsubscribe = browserDataRepository.subscribe(syncState);
    const testSeed = typeof window !== "undefined"
      ? (window as Window & { __DAILY_OS_TEST_SEED__?: AppData }).__DAILY_OS_TEST_SEED__
      : undefined;
    const seedFactory = testSeed
      ? () => structuredClone(testSeed)
      : process.env.NODE_ENV === "development" ? createDemoData : undefined;
    syncState(browserDataRepository.initialize(seedFactory));

    return unsubscribe;
  }, []);

  const updateData = useCallback((mutator: (draft: AppData) => void) => {
    browserDataRepository.update(mutator);
  }, []);

  const value = useMemo<StorageContextValue>(
    () => ({
      ...storageState,
      approximateUsage,
      updateData,
      repository: browserDataRepository,
    }),
    [approximateUsage, storageState, updateData],
  );

  return <StorageContext.Provider value={value}>{children}</StorageContext.Provider>;
}
