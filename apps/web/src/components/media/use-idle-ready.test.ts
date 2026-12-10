import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useIdleReady } from "./use-idle-ready";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useIdleReady (06 §16, P147)", () => {
  it("is not ready until the page has settled and the browser is idle", () => {
    vi.useFakeTimers();
    const request = vi.fn((run: () => void) => {
      run();
      return 1;
    });
    vi.stubGlobal("requestIdleCallback", request);
    vi.stubGlobal("cancelIdleCallback", vi.fn());
    const { result } = renderHook(() => useIdleReady());
    expect(result.current).toBe(false);
    act(() => vi.advanceTimersByTime(1999));
    expect(request).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(request).toHaveBeenCalledWith(expect.any(Function), {
      timeout: 1500,
    });
    expect(result.current).toBe(true);
  });

  it("is ready after the wait where the browser has no idle callback", () => {
    vi.useFakeTimers();
    vi.stubGlobal("requestIdleCallback", undefined);
    const { result } = renderHook(() => useIdleReady());
    act(() => vi.advanceTimersByTime(2000));
    expect(result.current).toBe(true);
  });

  it("asks for nothing once the part is gone", () => {
    vi.useFakeTimers();
    const request = vi.fn();
    vi.stubGlobal("requestIdleCallback", request);
    const { unmount } = renderHook(() => useIdleReady());
    unmount();
    act(() => vi.advanceTimersByTime(5000));
    expect(request).not.toHaveBeenCalled();
  });
});
// Unit tests of the idle gate: a settling wait, then an idle callback with a timeout, or the wait alone, and nothing after unmount.
