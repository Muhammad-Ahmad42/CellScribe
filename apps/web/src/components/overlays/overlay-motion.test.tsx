import { tokens } from "@cellscribe/tokens";
import { renderHook } from "@testing-library/react";
import { Direction } from "radix-ui";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const reduced = vi.hoisted(() => ({ value: false }));

vi.mock("motion/react", () => ({
  MotionGlobalConfig: {},
  useReducedMotion: () => reduced.value,
}));

import { fadePreset, useSlidePreset } from "./overlay-motion";

afterEach(() => {
  reduced.value = false;
});

const rightToLeft = ({ children }: { children: ReactNode }) => (
  <Direction.Provider dir="rtl">{children}</Direction.Provider>
);

describe("overlay motion (05 §8)", () => {
  it("slides a drawer in from the inline end, mirrored right to left", () => {
    const ltr = renderHook(() => useSlidePreset("end")).result.current;
    const rtl = renderHook(() => useSlidePreset("end"), {
      wrapper: rightToLeft,
    }).result.current;
    expect(ltr.initial).toEqual({ x: "100%" });
    expect(rtl.initial).toEqual({ x: "-100%" });
  });

  it("raises a sheet or a toast from the foot, the toast fading too", () => {
    expect(
      renderHook(() => useSlidePreset("bottom")).result.current.initial,
    ).toEqual({
      y: "100%",
    });
    expect(
      renderHook(() => useSlidePreset("bottom", true)).result.current.initial,
    ).toEqual({ y: "100%", opacity: 0 });
  });

  it("turns every slide into a plain fade on the fade token under reduced motion", () => {
    reduced.value = true;
    const preset = renderHook(() => useSlidePreset("start")).result.current;
    expect(preset.initial).toEqual(fadePreset.initial);
    expect(preset.animate).toEqual({
      opacity: 1,
      transition: expect.objectContaining({
        duration: tokens.motion.duration.fade / 1000,
      }),
    });
  });
});
// Unit tests of the overlay motion: the slide per edge and direction, the toast's fade, and the reduced form.
