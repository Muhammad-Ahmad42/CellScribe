import { deviceSessionFixtures } from "../mocks/device-session.fixtures";

import {
  clearVault,
  createDbKey,
  deleteDbKey,
  readDbKey,
  readVault,
  writeVault,
} from "./vault.secure";

const mockStored = new Map<string, string>();
const mockCalls: string[] = [];
const mockAccess = new Map<string, unknown>();

jest.mock("expo-secure-store", () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: "whenUnlocked",
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: "afterFirstUnlock",
  getItemAsync: async (key: string) => mockStored.get(key) ?? null,
  setItemAsync: async (
    key: string,
    value: string,
    options?: { keychainAccessible?: unknown },
  ) => {
    mockCalls.push(`set ${key}`);
    mockAccess.set(key, options?.keychainAccessible);
    mockStored.set(key, value);
  },
  deleteItemAsync: async (key: string) => {
    mockCalls.push(`delete ${key}`);
    mockStored.delete(key);
  },
}));

beforeEach(() => {
  mockStored.clear();
  mockCalls.length = 0;
});

describe("K1 · the SecureStore vault", () => {
  it("starts empty, so the guard opens sign-in", async () => {
    expect(await readVault()).toEqual({
      server: null,
      deviceToken: null,
      session: null,
      notice: null,
    });
  });

  it("writes the token last and reads the enrolment back", async () => {
    await writeVault({
      server: "https://api.example.com",
      session: deviceSessionFixtures.enrolled,
      deviceToken: "a".repeat(43),
    });
    expect(mockCalls.at(-1)).toBe("set cs.device_token");
    const contents = await readVault();
    expect(contents.deviceToken).toBe("a".repeat(43));
    expect(contents.session?.workspace.name).toBe("North region");
  });

  it("wipes the token first after the notice, and keeps the notice", async () => {
    await writeVault({
      deviceToken: "t",
      session: deviceSessionFixtures.enrolled,
    });
    mockCalls.length = 0;
    await clearVault(deviceSessionFixtures.revoked);
    expect(mockCalls).toEqual([
      "set cs.notice",
      "delete cs.device_token",
      "delete cs.session",
    ]);
    const contents = await readVault();
    expect(contents.deviceToken).toBeNull();
    expect(contents.notice).toEqual(deviceSessionFixtures.revoked);
  });

  it("drops a session it cannot read instead of trusting it", async () => {
    mockStored.set("cs.session", "{not json");
    expect((await readVault()).session).toBeNull();
  });

  it("keeps the session's speed-test pass only in the vault", async () => {
    await writeVault({ session: deviceSessionFixtures.enrolled });
    expect((await readVault()).session?.speed_test_server?.token).toBe(
      "st-fixture-pass",
    );
  });
});

describe("7.3 · the database key in the vault", () => {
  it("round-trips 32 random bytes kept after first unlock on this phone", async () => {
    expect(await readDbKey()).toBeNull();
    const key = await createDbKey();
    expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(await readDbKey()).toBe(key);
    expect(mockAccess.get("cs.db_key")).toBe("afterFirstUnlock");
    await deleteDbKey();
    expect(await readDbKey()).toBeNull();
  });

  it("treats a malformed key as missing", async () => {
    mockStored.set("cs.db_key", "short");
    expect(await readDbKey()).toBeNull();
  });
});
// Tests for the SecureStore vault: the token written last and wiped first, the notice, bad JSON dropped, and the database key.
