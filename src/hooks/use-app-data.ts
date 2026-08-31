"use client";

import { useContext } from "react";
import { StorageContext } from "@/components/storage/storage-provider";

export function useAppData() {
  const context = useContext(StorageContext);
  if (!context) throw new Error("useAppData must be used inside StorageProvider.");
  return context;
}
