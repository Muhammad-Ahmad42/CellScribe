import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { appError } from "@/lib/errors";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { notificationsService } from "../services";
import { createUnreadCountStore } from "./unread-count-store";

const WS = "11111111-1111-4111-8111-111111111111";

describe("unread count store", () => {
  beforeEach(() => setMockControls(DEFAULT_CONTROLS));
  afterEach(() => setMockControls(DEFAULT_CONTROLS));

  it("loads the count and is ready at 2", async () => {
    const store = createUnreadCountStore(WS);
    await store.getState().load();
    expect(store.getState().resource.status).toBe("ready");
    expect(store.getState().resource.data).toEqual({ count: 2 });
  });

  it("is empty at 0", async () => {
    setMockControls({ variants: { account: "none" } });
    const store = createUnreadCountStore(WS);
    await store.getState().load();
    expect(store.getState().resource.status).toBe("empty");
  });

  it("keeps the data when a refresh fails", async () => {
    const store = createUnreadCountStore(WS);
    await store.getState().load();
    vi.spyOn(notificationsService, "getUnreadCount").mockRejectedValue(
      appError("unavailable"),
    );
    await store.getState().refresh();
    const { resource } = store.getState();
    expect(resource.status).toBe("ready");
    expect(resource.data).toEqual({ count: 2 });
  });

  it("reloads when the toolbar changes the account controls", async () => {
    const store = createUnreadCountStore(WS);
    await store.getState().load();
    setMockControls({ variants: { account: "none" } });
    await vi.waitFor(() =>
      expect(store.getState().resource.status).toBe("empty"),
    );
  });
});
// Tests the unread count store: ready, empty at 0, kept data on a failed refresh, and reload on the toolbar's change.
