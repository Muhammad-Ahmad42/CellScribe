import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MOCK_SLOW_MS } from "@/lib/mock";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { emitMockEvent } from "@/lib/realtime/mocks";

import {
  notificationListService as service,
  resetMockNotifications,
} from "./notification-list-service.mock";

const WS = "11111111-1111-4111-8111-111111111111";
const OPTIONS = { idempotencyKey: "key-1", ifMatch: null };

describe("O3 · notification list service (mock)", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    resetMockNotifications();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.useRealTimers();
  });

  it("O3 answers the board in the default scenario, in this workspace", async () => {
    const page = await service.list(WS, null);
    expect(page.data).toHaveLength(4);
    expect(page.next_cursor).toBeNull();
    expect(page.data[0]?.target?.params.workspaceId).toBe(WS);
  });

  it("O3 answers an empty page in the empty scenario", async () => {
    setMockControls({ scenario: "empty" });
    await expect(service.list(WS, null)).resolves.toEqual({
      data: [],
      next_cursor: null,
    });
  });

  it("O3 fails in the error scenario, and with a rate limit", async () => {
    setMockControls({ scenario: "error" });
    await expect(service.list(WS, null)).rejects.toMatchObject({
      kind: "unavailable",
    });
    setMockControls({
      scenario: "error",
      variants: { account: "rateLimited" },
    });
    await expect(service.list(WS, null)).rejects.toMatchObject({
      kind: "rate_limited",
    });
  });

  it("O3 fails with no permission, and answers as default when partial or stale", async () => {
    setMockControls({ scenario: "no_permission" });
    await expect(service.list(WS, null)).rejects.toMatchObject({
      kind: "permission",
    });
    for (const scenario of ["partial", "stale"] as const) {
      setMockControls({ scenario });
      await expect(service.list(WS, null)).resolves.toMatchObject({
        data: expect.arrayContaining([expect.anything()]),
      });
    }
  });

  it("O3 answers after a delay in the slow scenario", async () => {
    vi.useFakeTimers();
    setMockControls({ scenario: "slow" });
    const answer = service.list(WS, null);
    await vi.advanceTimersByTimeAsync(MOCK_SLOW_MS);
    await expect(answer).resolves.toMatchObject({ next_cursor: null });
  });

  it("O3 pages the long list 20 at a time", async () => {
    setMockControls({ variants: { account: "long" } });
    const first = await service.list(WS, null);
    const second = await service.list(WS, first.next_cursor);
    const third = await service.list(WS, second.next_cursor);
    expect([first, second, third].map((page) => page.data.length)).toEqual([
      20, 20, 5,
    ]);
    expect(third.next_cursor).toBeNull();
  });

  it("O3 keeps a read item read, and marks all read up to a time", async () => {
    const [note] = (await service.list(WS, null)).data;
    await service.markRead(WS, note!.id, OPTIONS);
    const after = await service.list(WS, null);
    expect(after.data.filter((item) => item.read_at === null)).toHaveLength(1);
    await expect(
      service.markAllRead(WS, "2026-11-18T03:41:00Z", OPTIONS),
    ).resolves.toEqual({ count: 1 });
    const last = await service.list(WS, null);
    expect(last.data.every((item) => item.read_at !== null)).toBe(true);
  });

  it("O3 picks the variant's list, none being all read", async () => {
    setMockControls({ variants: { account: "none" } });
    const page = await service.list(WS, null);
    expect(page.data.every((item) => item.read_at !== null)).toBe(true);
    setMockControls({ variants: { account: "gone" } });
    const gone = await service.list(WS, null);
    expect(gone.data.some((item) => item.target === null)).toBe(true);
  });

  it("O3 adds the live arrival once notification.created plays", async () => {
    await service.list(WS, null);
    emitMockEvent("notificationCreated");
    const page = await service.list(WS, null);
    expect(page.data).toHaveLength(5);
    expect(page.data[0]?.id).toBe("019a8d07-3c6e-7a92-8f41-5b0e2c7d9a13");
  });
});
// Tests the mock list under each scenario, its paging, its kept reads, its variants and the live arrival.
