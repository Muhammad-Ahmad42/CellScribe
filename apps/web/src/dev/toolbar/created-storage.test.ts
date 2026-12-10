import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  DEFAULT_CONTROLS,
  getMockControls,
  setMockControls,
} from "@/lib/mock/controls";
import { buildMe } from "@/lib/session/mocks/build-me";
import {
  addMockWorkspace,
  mockCreatedMailbox,
  mockCreatedWorkspaces,
  resetMockCreated,
  restoreMockCreated,
} from "@/lib/session/mocks/mock-created";
import { sessionService } from "@/lib/session/services/session-service.mock";

import { CREATED_STORAGE_KEY, keepMockCreated } from "./created-storage";

const EAST = { name: "East region", time_zone: "Asia/Riyadh" };
const MAILBOX = "east@mail.cellscribe.example";
const stored = () => window.sessionStorage.getItem(CREATED_STORAGE_KEY);

function loadAgain() {
  restoreMockCreated([]);
  keepMockCreated();
}

beforeEach(() => {
  window.sessionStorage.clear();
  setMockControls({ rolePreset: "org_admin_no_membership" });
  loadAgain();
});

afterEach(() => {
  resetMockCreated();
  setMockControls(DEFAULT_CONTROLS);
});

describe("the workspaces the mock created (B3 §7)", () => {
  it("come back after a full load, with their mailbox, and /v1/me lists them", () => {
    const { id } = addMockWorkspace(EAST, MAILBOX);
    loadAgain();
    expect(mockCreatedWorkspaces()).toEqual([{ ...EAST, id }]);
    expect(mockCreatedMailbox(id)).toBe(MAILBOX);
    const { rolePreset: preset, release } = getMockControls();
    const me = buildMe({ preset, workspaceId: null, release });
    expect(me.workspaces).toMatchObject([{ id, role: "Workspace admin" }]);
    expect(me.workspaces[0]).not.toHaveProperty("mailbox");
  });

  it("get the next ID after the ones restored", () => {
    const first = addMockWorkspace(EAST, MAILBOX);
    loadAgain();
    const second = addMockWorkspace(EAST, MAILBOX);
    expect(second.id).not.toBe(first.id);
    loadAgain();
    expect(mockCreatedWorkspaces()).toHaveLength(2);
  });

  it("are gone, and out of the tab's storage, after sign-out", async () => {
    addMockWorkspace(EAST, MAILBOX);
    expect(stored()).toContain(MAILBOX);
    await sessionService.signOut();
    expect(stored()).toBeNull();
    loadAgain();
    expect(mockCreatedWorkspaces()).toEqual([]);
  });

  it.each(["{not json", "{}", '[{"workspace":{"id":1}}]', "[null]"])(
    "are none when the tab holds %s",
    (text) => {
      window.sessionStorage.setItem(CREATED_STORAGE_KEY, text);
      loadAgain();
      expect(mockCreatedWorkspaces()).toEqual([]);
    },
  );

  it("stay in memory when the browser refuses its storage", () => {
    const refuse = () => {
      throw new DOMException("refused", "SecurityError");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(refuse);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(refuse);
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(refuse);
    expect(() => loadAgain()).not.toThrow();
    const { id } = addMockWorkspace(EAST, MAILBOX);
    expect(mockCreatedMailbox(id)).toBe(MAILBOX);
    expect(() => resetMockCreated()).not.toThrow();
  });
});
// The created workspaces kept in the tab over a full load: restored, listed, cleared on sign-out, and harmless when storage is refused.
