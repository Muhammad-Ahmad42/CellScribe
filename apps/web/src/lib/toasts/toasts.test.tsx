import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import {
  createToastStore,
  TOAST_LIMIT,
  ToastProvider,
  useToast,
  useToasts,
} from "@/lib/toasts";

function wrapper({ children }: { children: ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}

describe("toast store", () => {
  it("adds a toast and returns its id", () => {
    const store = createToastStore();
    const id = store.getState().show({ tone: "status", message: "Saved" });
    expect(store.getState().toasts).toEqual([
      { id, tone: "status", message: "Saved" },
    ]);
  });

  it("keeps at most three and drops the oldest", () => {
    const store = createToastStore();
    for (const n of [1, 2, 3, 4]) {
      store.getState().show({ tone: "alert", message: `m${n}` });
    }
    const messages = store.getState().toasts.map((t) => t.message);
    expect(TOAST_LIMIT).toBe(3);
    expect(messages).toEqual(["m2", "m3", "m4"]);
  });

  it("dismisses one by id and ignores an unknown id", () => {
    const store = createToastStore();
    const a = store.getState().show({ tone: "status", message: "a" });
    store.getState().show({ tone: "status", message: "b" });
    store.getState().dismiss(a);
    store.getState().dismiss("nope");
    expect(store.getState().toasts.map((t) => t.message)).toEqual(["b"]);
  });

  it("gives each store its own list and ids", () => {
    const one = createToastStore();
    const two = createToastStore();
    one.getState().show({ tone: "status", message: "x" });
    expect(two.getState().toasts).toEqual([]);
  });
});

describe("ToastProvider and hooks", () => {
  it("shares one store between useToast and useToasts", () => {
    const { result } = renderHook(
      () => ({ api: useToast(), list: useToasts() }),
      { wrapper },
    );
    const onAct = vi.fn();
    let id = "";
    act(() => {
      id = result.current.api.show({
        tone: "alert",
        message: "Failed",
        action: { label: "Retry", onAct },
        retryAfter: 5,
      });
    });
    expect(result.current.list[0]).toMatchObject({
      tone: "alert",
      retryAfter: 5,
    });
    act(() => result.current.api.dismiss(id));
    expect(result.current.list).toHaveLength(0);
  });

  it("throws outside the provider", () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useToast())).toThrow("ToastProvider");
    quiet.mockRestore();
  });
});
// Tests for the toast store, its limit of three, the provider and the hooks.
