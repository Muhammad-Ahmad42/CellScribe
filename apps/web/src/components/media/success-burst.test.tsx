import { render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const doubles = vi.hoisted(() => ({
  reduced: false,
  load: vi.fn(),
  destroy: vi.fn(),
  listeners: new Map<string, () => void>(),
}));

vi.mock("motion/react", () => ({
  useReducedMotion: () => doubles.reduced,
}));

vi.mock("lottie-web/build/player/lottie_light", () => ({
  default: {
    loadAnimation: (settings: unknown) => {
      doubles.load(settings);
      return {
        addEventListener: (name: string, run: () => void) =>
          doubles.listeners.set(name, run),
        destroy: doubles.destroy,
      };
    },
  },
}));

import animation from "./assets/success-burst.json";
import { SuccessBurst } from "./success-burst";

afterEach(() => {
  doubles.reduced = false;
  doubles.listeners.clear();
  vi.clearAllMocks();
});

describe("SuccessBurst (E3 upload shot)", () => {
  it("plays our animation once on the SVG player and reports when it ends", async () => {
    const onDone = vi.fn();
    render(<SuccessBurst onDone={onDone} />);
    await waitFor(() => expect(doubles.load).toHaveBeenCalledTimes(1));
    expect(doubles.load).toHaveBeenCalledWith(
      expect.objectContaining({
        renderer: "svg",
        loop: false,
        autoplay: true,
        animationData: animation,
      }),
    );
    expect(onDone).not.toHaveBeenCalled();
    doubles.listeners.get("complete")?.();
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("is hidden from assistive technology and coloured by tokens", () => {
    const { container } = render(<SuccessBurst onDone={vi.fn()} />);
    const host = container.firstElementChild;
    expect(host?.getAttribute("aria-hidden")).toBe("true");
    expect(host?.className).toContain("[&_.cs-check_path]:stroke-success");
  });

  it("removes the player when it unmounts", async () => {
    const view = render(<SuccessBurst onDone={vi.fn()} />);
    await waitFor(() => expect(doubles.load).toHaveBeenCalled());
    view.unmount();
    expect(doubles.destroy).toHaveBeenCalledTimes(1);
  });

  it("shows nothing and ends at once under reduced motion", () => {
    doubles.reduced = true;
    const onDone = vi.fn();
    const { container } = render(<SuccessBurst onDone={onDone} />);
    expect(container.firstElementChild).toBeNull();
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(doubles.load).not.toHaveBeenCalled();
  });

  it("gives every layer a class the colours can find", () => {
    const classes = animation.layers.map((layer) => layer.cl);
    expect(classes).toEqual(["cs-check", "cs-spark", "cs-disc", "cs-ring"]);
  });
});
// Tests the success burst: one play on the SVG player, its end reported, removed on unmount, skipped under reduced motion.
