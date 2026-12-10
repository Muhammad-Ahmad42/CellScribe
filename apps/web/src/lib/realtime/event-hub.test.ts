import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createEventHub } from "./event-hub";
import { eventsFixtures } from "./mocks/events.fixtures";
import type { LiveEvent } from "./schemas/live-event-schema";
import type { LiveEventSource, StreamHandlers } from "./services/event-source";
import { FOLD_WINDOW_MS, PAUSE_AFTER_MS } from "./timers";

const step = (name: keyof typeof eventsFixtures): LiveEvent => {
  const fixture = eventsFixtures[name];
  if (fixture.kind !== "event") throw new Error(`${name} is not an event`);
  return fixture.event;
};

function scriptedSource() {
  let handlers: StreamHandlers | null = null;
  const source: LiveEventSource = {
    open: (_workspaceId, given) => {
      handlers = given;
      return () => {
        handlers = null;
      };
    },
  };
  const stream = () => {
    if (!handlers) throw new Error("The stream is not open.");
    return handlers;
  };
  return { source, stream };
}

let close: (() => void) | null = null;

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  close?.();
  close = null;
  vi.useRealTimers();
});

function connectedHub(onClosed?: () => Promise<boolean>) {
  const hub = createEventHub();
  const { source, stream } = scriptedSource();
  close = hub.connect(source, "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10", {
    onClosed,
  });
  return { hub, stream };
}

describe("the events hub: registration and bursts (06 §6.5)", () => {
  it("calls a handler for the types it follows, after the burst window", () => {
    const { hub, stream } = connectedHub();
    const handler = vi.fn();
    hub.register(["approval.requested", "approval.decided"], handler);
    stream().onEvent(step("approvalRequested"));
    expect(handler).not.toHaveBeenCalled();
    vi.advanceTimersByTime(FOLD_WINDOW_MS);
    expect(handler).toHaveBeenCalledWith(step("approvalRequested"), [
      step("approvalRequested"),
    ]);
  });

  it("folds a burst into one call per handler, with the latest event", () => {
    const { hub, stream } = connectedHub();
    const approvals = vi.fn();
    const bell = vi.fn();
    hub.register(["approval.requested", "approval.decided"], approvals);
    hub.register(["notification.created", "notification.read"], bell);
    stream().onEvent(step("approvalRequested"));
    stream().onEvent(step("notificationCreated"));
    stream().onEvent(step("approvalDecided"));
    stream().onEvent(step("notificationRead"));
    vi.advanceTimersByTime(FOLD_WINDOW_MS);
    expect(approvals).toHaveBeenCalledOnce();
    expect(approvals.mock.calls[0]?.[0]).toEqual(step("approvalDecided"));
    expect(approvals.mock.calls[0]?.[1]).toHaveLength(2);
    expect(bell).toHaveBeenCalledOnce();
    expect(bell.mock.calls[0]?.[0]).toEqual(step("notificationRead"));
  });

  it("skips a handler that follows nothing in the burst", () => {
    const { hub, stream } = connectedHub();
    const handler = vi.fn();
    hub.register(["notification.created"], handler);
    stream().onEvent(step("approvalRequested"));
    vi.advanceTimersByTime(FOLD_WINDOW_MS);
    expect(handler).not.toHaveBeenCalled();
  });

  it("follows one resource when given its ID", () => {
    const { hub, stream } = connectedHub();
    const mine = vi.fn();
    const other = vi.fn();
    const id = step("approvalRequested").resource_id ?? "";
    hub.register(["approval.requested"], mine, id);
    hub.register(["approval.requested"], other, "another-approval");
    stream().onEvent(step("approvalRequested"));
    vi.advanceTimersByTime(FOLD_WINDOW_MS);
    expect(mine).toHaveBeenCalledOnce();
    expect(other).not.toHaveBeenCalled();
  });

  it("reaches every handler with reset, whatever it follows", () => {
    const { hub, stream } = connectedHub();
    const handlers = [vi.fn(), vi.fn()];
    hub.register(["approval.decided"], handlers[0] ?? vi.fn(), "x");
    hub.register(["membership.changed"], handlers[1] ?? vi.fn());
    stream().onEvent(step("reset"));
    vi.advanceTimersByTime(FOLD_WINDOW_MS);
    for (const handler of handlers) {
      expect(handler).toHaveBeenCalledWith(step("reset"), [step("reset")]);
    }
  });

  it("stops calling a handler once it unregisters", () => {
    const { hub, stream } = connectedHub();
    const handler = vi.fn();
    const unregister = hub.register(["approval.requested"], handler);
    unregister();
    stream().onEvent(step("approvalRequested"));
    vi.advanceTimersByTime(FOLD_WINDOW_MS);
    expect(handler).not.toHaveBeenCalled();
  });

  it("keeps calling the others when one handler throws", () => {
    const { hub, stream } = connectedHub();
    const after = vi.fn();
    hub.register(["approval.requested"], () => {
      throw new Error("broken store");
    });
    hub.register(["approval.requested"], after);
    stream().onEvent(step("approvalRequested"));
    vi.advanceTimersByTime(FOLD_WINDOW_MS);
    expect(after).toHaveBeenCalledOnce();
  });
});

describe("the events hub: status (C1 §8, P54)", () => {
  it("is connected once the stream opens", () => {
    const { hub, stream } = connectedHub();
    expect(hub.status.getState()).toEqual({ connected: false, paused: false });
    stream().onOpen();
    expect(hub.status.getState()).toEqual({ connected: true, paused: false });
  });

  it("pauses after 30 s without a connection and resumes when it returns", () => {
    const { hub, stream } = connectedHub();
    stream().onOpen();
    stream().onDrop();
    vi.advanceTimersByTime(PAUSE_AFTER_MS - 1);
    expect(hub.status.getState()).toEqual({ connected: false, paused: false });
    vi.advanceTimersByTime(1);
    expect(hub.status.getState().paused).toBe(true);
    stream().onOpen();
    expect(hub.status.getState()).toEqual({ connected: true, paused: false });
  });

  it("never pauses for a drop shorter than 30 s", () => {
    const { hub, stream } = connectedHub();
    stream().onOpen();
    stream().onDrop();
    vi.advanceTimersByTime(PAUSE_AFTER_MS / 2);
    stream().onOpen();
    vi.advanceTimersByTime(PAUSE_AFTER_MS);
    expect(hub.status.getState().paused).toBe(false);
  });

  it("pauses when the stream never connects", () => {
    const { hub } = connectedHub();
    vi.advanceTimersByTime(PAUSE_AFTER_MS);
    expect(hub.status.getState().paused).toBe(true);
  });

  it("asks for a session check when the stream closes for good", () => {
    const onClosed = vi.fn(async () => false);
    const { stream } = connectedHub(onClosed);
    stream().onClose();
    expect(onClosed).toHaveBeenCalledOnce();
  });
});
// Unit tests of the events hub: registration, folding a burst, one resource, reset to all, unregistering, connected and paused.
