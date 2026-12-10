import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { appError } from "@/lib/errors";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { NORTH } from "@/lib/session/mocks/mock-directory";

import { approvalsService } from "../services";
import { createApprovalsCountStore } from "./approvals-count-store";

const WS = NORTH.id;

describe("approvals count store", () => {
  beforeEach(() => setMockControls(DEFAULT_CONTROLS));
  afterEach(() => setMockControls(DEFAULT_CONTROLS));

  it("loads the count and is ready at 3", async () => {
    const store = createApprovalsCountStore(WS);
    await store.getState().load();
    expect(store.getState().resource.status).toBe("ready");
    expect(store.getState().resource.data).toEqual({ count: 3 });
  });

  it("is empty at 0", async () => {
    setMockControls({ variants: { approvals: "none" } });
    const store = createApprovalsCountStore(WS);
    await store.getState().load();
    expect(store.getState().resource.status).toBe("empty");
  });

  it("is in error when the first load fails", async () => {
    setMockControls({ scenario: "error" });
    const store = createApprovalsCountStore(WS);
    await store.getState().load();
    expect(store.getState().resource.status).toBe("error");
  });

  it("keeps the data when a refresh fails", async () => {
    const store = createApprovalsCountStore(WS);
    await store.getState().load();
    vi.spyOn(approvalsService, "getWaitingCount").mockRejectedValue(
      appError("unavailable"),
    );
    await store.getState().refresh();
    const { resource } = store.getState();
    expect(resource.status).toBe("ready");
    expect(resource.data).toEqual({ count: 3 });
    expect(resource.error?.kind).toBe("unavailable");
  });

  it("reloads when the toolbar changes the approvals controls", async () => {
    const store = createApprovalsCountStore(WS);
    await store.getState().load();
    setMockControls({ variants: { approvals: "many" } });
    await vi.waitFor(() =>
      expect(store.getState().resource.data).toEqual({ count: 120 }),
    );
  });

  it("does not reload for another source's controls", async () => {
    const store = createApprovalsCountStore(WS);
    await store.getState().load();
    const read = vi.spyOn(approvalsService, "getWaitingCount");
    setMockControls({ overrides: { session: "error" } });
    expect(read).not.toHaveBeenCalled();
  });
});
// Tests the approvals count store: ready, empty at 0, error, kept data on a failed refresh, and reload on the toolbar's change.
