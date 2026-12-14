import { deleteDatabaseAsync, openDatabaseAsync } from "expo-sqlite";

import { dataSource } from "@/lib/config/app-config";
import {
  createDbKey,
  deleteDbKey,
  readDbKey,
} from "@/lib/session/services/vault.secure";

import { memoryAdapter } from "./memory-adapter";
import { repositoriesOn, type Repositories } from "./repositories";
import { migrate, sqliteAdapter } from "./sqlite-adapter";
import type { Adapter } from "./table";

export const DB_NAME = "cellscribe.db";

let adapter: Adapter | null = null;
let opening: Promise<Repositories> | null = null;

async function keyOrReset(): Promise<string> {
  const stored = await readDbKey();
  if (stored) return stored;
  await deleteDatabaseAsync(DB_NAME).catch(() => undefined);
  return createDbKey();
}

async function openEncrypted(): Promise<Adapter> {
  const key = await keyOrReset();
  const db = await openDatabaseAsync(DB_NAME);
  await db.execAsync(`PRAGMA key = "x'${key}'";`);
  await db.execAsync("PRAGMA journal_mode = WAL;");
  await migrate(db);
  return sqliteAdapter(db);
}

async function open(): Promise<Repositories> {
  adapter = dataSource === "http" ? await openEncrypted() : memoryAdapter();
  return repositoriesOn(adapter);
}

export function openDb(): Promise<Repositories> {
  opening ??= open().catch((error: unknown) => {
    opening = null;
    throw error;
  });
  return opening;
}

export async function wipeDb(): Promise<void> {
  const current = adapter;
  adapter = null;
  opening = null;
  await current?.close();
  if (current?.kind !== "sqlite" && dataSource !== "http") return;
  await deleteDatabaseAsync(DB_NAME).catch(() => undefined);
  await deleteDbKey();
}

export function resetMemoryDb(): void {
  adapter = null;
  opening = null;
}
// Opens the phone's store once: SQLCipher keyed from the vault, empty again if the key is lost; memory on mock data; the wipe deletes both.
