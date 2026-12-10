import { afterEach, describe, expect, it, vi } from "vitest";

import { countsAsActivity, trackActivity } from "./activity-tracker";

const trusted = (type: string, movement = 0) => ({
  type,
  isTrusted: true,
  movementX: movement,
  movementY: 0,
});

let stop: (() => void) | null = null;

afterEach(() => {
  stop?.();
  stop = null;
});

describe("activity for the idle clock (06 §5, O14-Q2)", () => {
  it("counts trusted pointer, key, wheel and touch gestures", () => {
    for (const type of ["pointerdown", "keydown", "wheel", "touchstart"]) {
      expect(countsAsActivity(trusted(type)), type).toBe(true);
    }
  });

  it("counts a pointer move only when the pointer really moved", () => {
    expect(countsAsActivity(trusted("pointermove"))).toBe(false);
    expect(countsAsActivity(trusted("pointermove", 3))).toBe(true);
  });

  it("never counts an event that code made", () => {
    expect(countsAsActivity({ ...trusted("keydown"), isTrusted: false })).toBe(
      false,
    );
  });

  it("ignores a dispatched key press, which is not trusted", () => {
    const onActive = vi.fn();
    stop = trackActivity(onActive, vi.fn());
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "a" }));
    expect(onActive).not.toHaveBeenCalled();
  });

  it("does not listen for scroll, which code and refetches can cause", () => {
    const onActive = vi.fn();
    stop = trackActivity(onActive, vi.fn(), () => true);
    document.dispatchEvent(new Event("scroll"));
    expect(onActive).not.toHaveBeenCalled();
    document.dispatchEvent(new Event("pointerdown"));
    expect(onActive).toHaveBeenCalledOnce();
  });

  it("ignores gestures while the tab is hidden", () => {
    const hidden = vi
      .spyOn(document, "visibilityState", "get")
      .mockReturnValue("hidden");
    const onActive = vi.fn();
    stop = trackActivity(onActive, vi.fn(), () => true);
    document.dispatchEvent(new Event("pointerdown"));
    expect(onActive).not.toHaveBeenCalled();
    hidden.mockRestore();
  });
});
// Unit tests of the activity tracker: trusted gestures count, a still pointer, code-made events and scroll do not.
