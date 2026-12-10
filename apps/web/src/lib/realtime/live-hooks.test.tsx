import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionProvider, useSessionActions } from "@/lib/session";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";

import { EventsProvider } from "./events-provider";
import { useLiveEvent, useLiveStatus } from "./live-hooks";
import { emitMockEvent } from "./mocks/mock-event-bus";
import { eventSource } from "./services/event-source.mock";
import { FOLD_WINDOW_MS, PAUSE_AFTER_MS } from "./timers";

const WORKSPACE = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";

function frame() {
  const fake = fakeSession();
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <SessionProvider service={fake.service}>
      <EventsProvider workspaceId={WORKSPACE} source={eventSource}>
        {children}
      </EventsProvider>
    </SessionProvider>
  );
  return { fake, wrapper: Wrapper };
}

async function settle(milliseconds = 0) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(milliseconds);
  });
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("useLiveEvent (06 §6.5, C1 §6)", () => {
  it("calls its handler once for a burst of the types it follows", async () => {
    const onEvent = vi.fn();
    const { wrapper } = frame();
    renderHook(
      () => useLiveEvent(["approval.requested", "approval.decided"], onEvent),
      { wrapper },
    );
    await settle();
    act(() => {
      emitMockEvent("approvalRequested");
      emitMockEvent("approvalDecided");
      emitMockEvent("notificationCreated");
    });
    await settle(FOLD_WINDOW_MS);
    expect(onEvent).toHaveBeenCalledOnce();
    expect(onEvent.mock.calls[0]?.[0].type).toBe("approval.decided");
  });

  it("uses the latest handler without registering again", async () => {
    const first = vi.fn();
    const second = vi.fn();
    const { wrapper } = frame();
    const { rerender } = renderHook(
      ({ handler }) => useLiveEvent(["notification.read"], handler),
      { wrapper, initialProps: { handler: first } },
    );
    rerender({ handler: second });
    await settle();
    act(() => emitMockEvent("notificationRead"));
    await settle(FOLD_WINDOW_MS);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
  });

  it("refreshes /v1/me on membership.changed and on reset", async () => {
    const { fake, wrapper } = frame();
    renderHook(() => null, { wrapper });
    await settle();
    expect(fake.service.getMe).toHaveBeenCalledOnce();
    act(() => emitMockEvent("membershipChanged"));
    await settle(FOLD_WINDOW_MS);
    expect(fake.service.getMe).toHaveBeenCalledTimes(2);
    act(() => emitMockEvent("reset"));
    await settle(FOLD_WINDOW_MS);
    expect(fake.service.getMe).toHaveBeenCalledTimes(3);
  });

  it("closes the stream once the session ends", async () => {
    const onEvent = vi.fn();
    const { wrapper } = frame();
    const { result } = renderHook(
      () => {
        useLiveEvent(["approval.requested"], onEvent);
        return { actions: useSessionActions(), status: useLiveStatus() };
      },
      { wrapper },
    );
    await settle();
    expect(result.current.status.connected).toBe(true);
    act(() => result.current.actions.expire("idle"));
    act(() => emitMockEvent("approvalRequested"));
    await settle(FOLD_WINDOW_MS);
    expect(onEvent).not.toHaveBeenCalled();
    expect(result.current.status.connected).toBe(false);
  });

  it("does nothing outside an EventsProvider", () => {
    const onEvent = vi.fn();
    expect(() =>
      renderHook(() => useLiveEvent(["approval.requested"], onEvent)),
    ).not.toThrow();
  });
});

describe("useLiveStatus (C1 §8, P54)", () => {
  it("is connected once the stream opens", async () => {
    const { wrapper } = frame();
    const { result } = renderHook(() => useLiveStatus(), { wrapper });
    await settle();
    expect(result.current).toEqual({ connected: true, paused: false });
  });

  it("pauses 30 s after the stream drops, and resumes when it is back", async () => {
    const { wrapper } = frame();
    const { result } = renderHook(() => useLiveStatus(), { wrapper });
    await settle();
    act(() => emitMockEvent("streamDropped"));
    expect(result.current).toEqual({ connected: false, paused: false });
    await settle(PAUSE_AFTER_MS);
    expect(result.current.paused).toBe(true);
    act(() => emitMockEvent("streamRestored"));
    expect(result.current).toEqual({ connected: true, paused: false });
  });

  it("reads offline, not paused, outside an EventsProvider", () => {
    const { result } = renderHook(() => useLiveStatus());
    expect(result.current).toEqual({ connected: false, paused: false });
  });
});
// Hook tests of live updates through the mock stream: folding, the latest handler, /v1/me refreshes, connected and paused.
