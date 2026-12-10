import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { eventSource, streamPath } from "./event-source.http";

class FakeEventSource {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSED = 2;
  static last: FakeEventSource | null = null;
  readyState = FakeEventSource.CONNECTING;
  onopen: (() => void) | null = null;
  onmessage:
    ((message: { data: unknown; lastEventId: string }) => void) | null = null;
  onerror: (() => void) | null = null;
  closed = false;

  constructor(readonly url: string) {
    FakeEventSource.last = this;
  }

  close() {
    this.closed = true;
  }
}

const handlersSpy = () => ({
  onEvent: vi.fn(),
  onOpen: vi.fn(),
  onDrop: vi.fn(),
  onClose: vi.fn(),
});

const source = () => {
  const opened = FakeEventSource.last;
  if (!opened) throw new Error("No EventSource was opened.");
  return opened;
};

beforeEach(() => vi.stubGlobal("EventSource", FakeEventSource));
afterEach(() => {
  vi.unstubAllGlobals();
  FakeEventSource.last = null;
});

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";

describe("the live event source (06 §6.5, L9)", () => {
  it("opens the forwarder's stream for the workspace", () => {
    eventSource.open(WS, handlersSpy());
    expect(source().url).toBe(`/api/v1/workspaces/${WS}/events`);
  });

  it("refuses a workspace ID that is not a UUID", () => {
    for (const id of ["a/b", "../admin", `${WS}?x=1`, ""]) {
      expect(streamPath(id), id).toBeNull();
      eventSource.open(id, handlersSpy());
    }
    expect(FakeEventSource.last).toBeNull();
  });

  it("reopens from the last event ID as a query parameter", () => {
    eventSource.open(WS, handlersSpy(), { lastEventId: "1843:27" });
    expect(source().url).toBe(
      `/api/v1/workspaces/${WS}/events?last_event_id=1843%3A27`,
    );
  });

  it("passes each message's live event and ID on, and ignores what breaks the contract", () => {
    const handlers = handlersSpy();
    eventSource.open(WS, handlers);
    const event = {
      type: "approval.requested",
      resource_type: "approval",
      resource_id: "a",
      version: "1",
    };
    const data = JSON.stringify(event);
    source().onmessage?.({ data, lastEventId: "1843:28" });
    source().onmessage?.({ data: "not json", lastEventId: "" });
    source().onmessage?.({ data: '{"type":"x.y"}', lastEventId: "" });
    expect(handlers.onEvent).toHaveBeenCalledOnce();
    expect(handlers.onEvent).toHaveBeenCalledWith(event, "1843:28");
  });

  it("reports an opening, a drop while reconnecting, and a close for good", () => {
    const handlers = handlersSpy();
    eventSource.open(WS, handlers);
    source().onopen?.();
    source().readyState = FakeEventSource.CONNECTING;
    source().onerror?.();
    source().readyState = FakeEventSource.CLOSED;
    source().onerror?.();
    expect(handlers.onOpen).toHaveBeenCalledOnce();
    expect(handlers.onDrop).toHaveBeenCalledOnce();
    expect(handlers.onClose).toHaveBeenCalledOnce();
  });

  it("closes the EventSource when the stream is closed", () => {
    eventSource.open(WS, handlersSpy())();
    expect(source().closed).toBe(true);
  });
});
// Contract test of the live event source against a fake EventSource: a UUID path, last_event_id, parsed events, drops, close.
