export class StorageValidationError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "StorageValidationError";
  }
}

export class UnsupportedSchemaVersionError extends Error {
  constructor(version: number) {
    super(`This backup uses schema version ${version}, which is newer than this application supports.`);
    this.name = "UnsupportedSchemaVersionError";
  }
}

export class StorageWriteProtectedError extends Error {
  constructor() {
    super("Stored data needs attention before changes can be saved. Restore a backup or explicitly reset the data.");
    this.name = "StorageWriteProtectedError";
  }
}
