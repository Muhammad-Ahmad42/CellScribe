import { afterEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { eventsFixtures } from "../mocks/events.fixtures";
import { emitMockEvent, emitMockLiveEvent } from "../mocks/mock-event-bus";
import { eventSource } from "./event-source.mock";

const WORKSPACE = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";

const handlersSpy = () => ({
  onEvent: vi.fn(),
  onOpen: vi.fn(),
  onDrop: vi.fn(),
  onClose: vi.fn(),
});

let close: (() => void) | null = null;

afterEach(() => {
  close?.();
  close = null;
  setMockControls(DEFAULT_CONTROLS);
});

describe("the mock event source (06 §6.5, C1 §6)", () => {
  it("connects at once", async () => {
    const handlers = handlersSpy();
    close = eventSource.open(WORKSPACE, handlers);
    await Promise.resolve();
    expect(handlers.onOpen).toHaveBeenCalledOnce();
  });

  it("plays the event emitMockEvent names", () => {
    const handlers = handlersSpy();
    close = eventSource.open(WORKSPACE, handlers);
    emitMockEvent("notificationRead");
    const played = eventsFixtures.notificationRead;
    expect(handlers.onEvent).toHaveBeenCalledWith(
      played.kind === "event" ? played.event : null,
    );
  });

  it("drops and restores the stream", () => {
    const handlers = handlersSpy();
    close = eventSource.open(WORKSPACE, handlers);
    emitMockEvent("streamDropped");
    expect(handlers.onDrop).toHaveBeenCalledOnce();
    emitMockEvent("streamRestored");
    expect(handlers.onOpen).toHaveBeenCalled();
  });

  it("plays an event a mock write raises", () => {
    const handlers = handlersSpy();
    close = eventSource.open(WORKSPACE, handlers);
    const event = {
      type: "approval.decided" as const,
      resource_type: "approval",
      resource_id: "a",
      version: "7",
    };
    emitMockLiveEvent(event);
    expect(handlers.onEvent).toHaveBeenCalledWith(event);
  });

  it("never connects under the error scenario", async () => {
    setMockControls({ overrides: { events: "error" } });
    const handlers = handlersSpy();
    close = eventSource.open(WORKSPACE, handlers);
    await Promise.resolve();
    emitMockEvent("approvalRequested");
    expect(handlers.onOpen).not.toHaveBeenCalled();
    expect(handlers.onEvent).not.toHaveBeenCalled();
  });

  it("hears nothing once closed", () => {
    const handlers = handlersSpy();
    eventSource.open(WORKSPACE, handlers)();
    emitMockEvent("approvalRequested");
    expect(handlers.onEvent).not.toHaveBeenCalled();
  });
});
// Unit tests of the mock event source: it connects, plays each fixture and mock write, drops and restores, and the error scenario.
