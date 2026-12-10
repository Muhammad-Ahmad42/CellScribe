import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useOpenState } from "./use-open-state";

describe("useOpenState", () => {
  it("keeps its own state when nobody controls it", () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() => useOpenState({ onOpenChange }));
    expect(result.current[0]).toBe(false);
    act(() => result.current[1](true));
    expect(result.current[0]).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it("follows its opener when controlled and only reports changes", () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() =>
      useOpenState({ open: false, onOpenChange }),
    );
    act(() => result.current[1](true));
    expect(result.current[0]).toBe(false);
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });
});
// Unit tests of the overlay open state: kept inside when uncontrolled, followed when controlled.
