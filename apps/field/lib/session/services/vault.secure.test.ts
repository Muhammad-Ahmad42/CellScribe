import { deviceSessionFixtures } from "../mocks/device-session.fixtures";

import { clearVault, readVault, writeVault } from "./vault.secure";

const mockStored = new Map<string, string>();
const mockCalls: string[] = [];

jest.mock("expo-secure-store", () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 0,
  getItemAsync: async (key: string) => mockStored.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => {
    mockCalls.push(`set ${key}`);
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
});
// Tests for K1's SecureStore vault: empty start, the token written last and wiped first, the notice kept, bad JSON dropped.
