import { render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const idle = vi.hoisted(() => ({ ready: false }));

vi.mock("./use-idle-ready", () => ({ useIdleReady: () => idle.ready }));

import { AmbientBackground } from "./ambient-background";

function stubIdle() {
  idle.ready = true;
}

afterEach(() => {
  idle.ready = false;
  vi.unstubAllGlobals();
});

describe("AmbientBackground (05 §12, P243)", () => {
  it("draws the ground as a fixed layer in the theme's fill, hidden from assistive technology", () => {
    const { container } = render(<AmbientBackground />);
    const ground = container.firstElementChild;
    expect(ground).toHaveAttribute("aria-hidden", "true");
    expect(ground?.className).toContain("solid-ground:hidden");
    expect(ground?.className).toContain("fixed");
    expect(ground?.classList).toContain("bg-bg");
    expect(container.querySelector("img")).toBeNull();
  });

  it("draws only the plain ground until the browser is idle", () => {
    const { container } = render(<AmbientBackground />);
    expect(container.querySelector("canvas")).toBeNull();
  });

  it("draws the network globe once idle: its halo, canvas, orbits and sparks", async () => {
    stubIdle();
    const { container } = render(<AmbientBackground />);
    await waitFor(() =>
      expect(container.querySelectorAll("canvas")).toHaveLength(1),
    );
    expect(container.querySelectorAll("svg")).toHaveLength(3);
    expect(container.querySelector("mask")).not.toBeNull();
  });

  it("moves only by token animations that reduced motion switches off", async () => {
    stubIdle();
    const { container } = render(<AmbientBackground />);
    await waitFor(() =>
      expect(container.querySelector("canvas")).not.toBeNull(),
    );
    const moving = [...container.querySelectorAll("[class*='animate-']")];
    expect(moving.length).toBeGreaterThan(10);
    for (const part of moving) {
      expect(part.getAttribute("class")).toMatch(
        /animate-(globe-glow|orbit-signal|mesh-pulse|particle)/,
      );
    }
  });

  it("adds no video unless a loop is given", () => {
    const { container } = render(<AmbientBackground />);
    expect(container.querySelector("video")).toBeNull();
  });

  it("has no globe over a loop or without the ground", () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    const loop = render(<AmbientBackground video={[]} />);
    expect(loop.container.querySelector("canvas")).toBeNull();
    const none = render(<AmbientBackground image={false} />);
    expect(none.container.querySelector("canvas")).toBeNull();
    expect(none.container.firstElementChild?.className).not.toContain("bg-bg");
  });
});
// Unit tests of the ground: a fixed layer in the theme's fill, hidden on solid grounds, the globe's parts, token animations only, no video.
