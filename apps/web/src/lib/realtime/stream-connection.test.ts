import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createLiveStatus } from "./live-status";
import type {
  LiveEventSource,
  OpenOptions,
  StreamHandlers,
} from "./services/event-source";
import { openConnection } from "./stream-connection";
import { systemTimers } from "./timers";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const EVENT = {
  type: "approval.requested" as const,
  resource_type: "approval",
  resource_id: "a",
  version: "1",
};

function recordingSource() {
  const opens: { handlers: StreamHandlers; options?: OpenOptions }[] = [];
  const source: LiveEventSource = {
    open: (_id, handlers, options) => {
      opens.push({ handlers, options });
      return () => undefined;
    },
  };
  const latest = () => {
    const open = opens.at(-1);
    if (!open) throw new Error("Nothing was opened.");
    return open.handlers;
  };
  return { source, opens, latest };
}

let stop: (() => void) | null = null;

function connect(onClosed: () => Promise<boolean>) {
  const recorded = recordingSource();
  stop = openConnection({
    source: recorded.source,
    workspaceId: WS,
    timers: systemTimers,
    status: createLiveStatus(systemTimers),
    push: vi.fn(),
    onClosed,
  });
  return recorded;
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  stop?.();
  stop = null;
  vi.useRealTimers();
});

describe("reopening the stream (06 §6.5, security 7)", () => {
  it("checks the session, then reopens after 1 s from the last event ID", async () => {
    const check = vi.fn(async () => true);
    const { opens, latest } = connect(check);
    latest().onEvent(EVENT, "1843:27");
    latest().onClose();
    await vi.advanceTimersByTimeAsync(999);
    expect(check).toHaveBeenCalledOnce();
    expect(opens).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(opens).toHaveLength(2);
    expect(opens[1]?.options).toEqual({ lastEventId: "1843:27" });
  });

  it("reopens without an event ID after a reset", async () => {
    const { opens, latest } = connect(async () => true);
    latest().onEvent(EVENT, "1843:27");
    latest().onEvent({ ...EVENT, type: "reset" }, undefined);
    latest().onClose();
    await vi.advanceTimersByTimeAsync(1000);
    expect(opens[1]?.options).toEqual({ lastEventId: null });
  });

  it("backs off 1 s, 2 s, 5 s, then 30 s", async () => {
    const { opens, latest } = connect(async () => true);
    for (const wait of [1000, 2000, 5000, 30_000, 30_000]) {
      const before = opens.length;
      latest().onClose();
      await vi.advanceTimersByTimeAsync(wait - 1);
      expect(opens, `${wait}`).toHaveLength(before);
      await vi.advanceTimersByTimeAsync(1);
      expect(opens).toHaveLength(before + 1);
    }
  });

  it("starts the backoff again once the stream opens", async () => {
    const { opens, latest } = connect(async () => true);
    latest().onClose();
    await vi.advanceTimersByTimeAsync(1000);
    latest().onClose();
    await vi.advanceTimersByTimeAsync(2000);
    latest().onOpen();
    latest().onClose();
    await vi.advanceTimersByTimeAsync(1000);
    expect(opens).toHaveLength(4);
  });

  it("checks again instead of reopening while the check fails", async () => {
    const check = vi.fn(async () => false);
    const { opens, latest } = connect(check);
    latest().onClose();
    await vi.advanceTimersByTimeAsync(1000 + 2000);
    expect(check).toHaveBeenCalledTimes(3);
    expect(opens).toHaveLength(1);
  });

  it("never reopens once stopped", async () => {
    const { opens, latest } = connect(async () => true);
    latest().onClose();
    await vi.advanceTimersByTimeAsync(0);
    stop?.();
    stop = null;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(opens).toHaveLength(1);
  });
});
// Unit tests of the stream connection: a session check, the reopen from last_event_id, the backoff, its reset, and a stop.
