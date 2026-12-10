import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const reduced = vi.hoisted(() => ({ value: false }));

vi.mock("motion/react", () => ({
  MotionGlobalConfig: {},
  useReducedMotion: () => reduced.value,
}));

const gate = vi.hoisted(() => ({ wake: vi.fn() }));

vi.mock("./motion-gate", () => ({ wakeMotion: gate.wake }));

import { useMotionPreset } from "./use-motion-preset";

afterEach(() => {
  reduced.value = false;
  gate.wake.mockClear();
});

describe("useMotionPreset (05 §8)", () => {
  it("fades menus at the menu duration by default", () => {
    const { result } = renderHook(() => useMotionPreset("menu"));
    expect(result.current.initial).toEqual({ opacity: 0 });
  });

  it("shows menus at once and keeps charts still under reduced motion", () => {
    reduced.value = true;
    const menu = renderHook(() => useMotionPreset("menu")).result.current;
    const chart = renderHook(() => useMotionPreset("chartReveal")).result
      .current;
    expect(menu.initial).toEqual({ opacity: 1 });
    expect(chart.initial).toEqual({ pathLength: 1 });
  });

  it("wakes Motion when a part moves, and not for a closed one", () => {
    renderHook(() => useMotionPreset("menu", false));
    expect(gate.wake).not.toHaveBeenCalled();
    renderHook(() => useMotionPreset("menu"));
    expect(gate.wake).toHaveBeenCalledOnce();
  });

  it("keeps the page fade but drops the rise under reduced motion", () => {
    reduced.value = true;
    const page = renderHook(() => useMotionPreset("page")).result.current;
    expect(page.initial).toEqual({ opacity: 0, y: 0 });
  });
});
// Unit tests of the preset choice: the full presets by default, and the reduced forms when the reader asks for less motion.
