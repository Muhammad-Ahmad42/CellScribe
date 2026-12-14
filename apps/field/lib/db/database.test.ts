import { openDb, wipeDb } from "./database";

const mockStored = new Map<string, string>();
const mockSteps: string[] = [];

jest.mock("@/lib/config/app-config", () => ({ dataSource: "http" }));

jest.mock("expo-secure-store", () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: "whenUnlocked",
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: "afterFirstUnlock",
  getItemAsync: async (key: string) => mockStored.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => {
    mockSteps.push(`set ${key}`);
    mockStored.set(key, value);
  },
  deleteItemAsync: async (key: string) => {
    mockSteps.push(`delete ${key}`);
    mockStored.delete(key);
  },
}));

jest.mock("expo-sqlite", () => ({
  deleteDatabaseAsync: async (name: string) => {
    mockSteps.push(`remove ${name}`);
  },
  openDatabaseAsync: async (name: string) => {
    mockSteps.push(`open ${name}`);
    return {
      execAsync: async (sql: string) => {
        if (sql.startsWith("PRAGMA key")) mockSteps.push(sql);
      },
      runAsync: async () => ({ lastInsertRowId: 1, changes: 1 }),
      getAllAsync: async () => [],
      getFirstAsync: async () => ({ user_version: 99 }),
      closeAsync: async () => undefined,
    };
  },
}));

const KEY = "ab".repeat(32);

beforeEach(async () => {
  await wipeDb();
  mockStored.clear();
  mockSteps.length = 0;
});

describe("7.3 · the encrypted store's key", () => {
  it("opens with the key the vault already holds and keeps the data", async () => {
    mockStored.set("cs.db_key", KEY);
    await openDb();
    expect(mockSteps).toEqual([
      "open cellscribe.db",
      `PRAGMA key = "x'${KEY}'";`,
    ]);
  });

  it("removes the old file before making a new key when the key is missing", async () => {
    await openDb();
    expect(mockSteps.slice(0, 3)).toEqual([
      "remove cellscribe.db",
      "set cs.db_key",
      "open cellscribe.db",
    ]);
    const fresh = mockStored.get("cs.db_key");
    expect(fresh).toMatch(/^[0-9a-f]{64}$/);
    expect(mockSteps[3]).toBe(`PRAGMA key = "x'${fresh}'";`);
  });

  it("deletes the file and the key on a wipe", async () => {
    mockStored.set("cs.db_key", KEY);
    await openDb();
    mockSteps.length = 0;
    await wipeDb();
    expect(mockSteps).toEqual(["remove cellscribe.db", "delete cs.db_key"]);
  });
});
// Tests the encrypted store's key from the vault: reused when present, a reset to an empty file when lost, and the wipe.
