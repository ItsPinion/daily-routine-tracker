import { BrowserStorageAdapter } from "./adapter";
import { DataRepository } from "./repository";

export const browserDataRepository = new DataRepository(new BrowserStorageAdapter());
