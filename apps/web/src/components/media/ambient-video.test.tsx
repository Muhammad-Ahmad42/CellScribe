import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AmbientVideo } from "./ambient-video";

const SOURCES = [{ src: "/loop.webm", type: "video/webm" }] as const;

function setVisibility(state: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value: state,
  });
  document.dispatchEvent(new Event("visibilitychange"));
}

beforeEach(() => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (query: string) => ({
      matches: !query.includes("transparency"),
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }),
  });
  document.documentElement.dataset.theme = "dark";
});

afterEach(() => {
  vi.restoreAllMocks();
  delete document.documentElement.dataset.theme;
});

describe("AmbientVideo (05 §12)", () => {
  it("pauses while the tab is hidden and plays again when it returns", () => {
    const pause = vi
      .spyOn(HTMLMediaElement.prototype, "pause")
      .mockImplementation(() => undefined);
    const play = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockImplementation(() => Promise.resolve());
    const { container } = render(<AmbientVideo sources={SOURCES} />);
    expect(container.querySelector("video")).not.toBeNull();
    act(() => setVisibility("hidden"));
    expect(pause).toHaveBeenCalledTimes(1);
    expect(container.querySelector("video")).not.toBeNull();
    act(() => setVisibility("visible"));
    expect(play).toHaveBeenCalled();
  });

  it("adds no video in Daylight", () => {
    document.documentElement.dataset.theme = "light";
    const { container } = render(<AmbientVideo sources={SOURCES} />);
    expect(container.querySelector("video")).toBeNull();
  });
});
// Unit tests of the ambient loop: paused, not removed, on a hidden tab; never added off the Midnight glass ground.
