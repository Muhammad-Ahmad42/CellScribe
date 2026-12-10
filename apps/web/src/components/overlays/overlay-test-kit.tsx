import { render, type RenderOptions } from "@testing-library/react";
import { LazyMotion, MotionGlobalConfig, domAnimation } from "motion/react";
import type { ReactElement, ReactNode } from "react";

MotionGlobalConfig.skipAnimations = true;

class StillResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver ??= StillResizeObserver;
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => undefined;

function MotionHarness({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      {children}
    </LazyMotion>
  );
}

export function renderOverlay(ui: ReactElement, options?: RenderOptions) {
  return render(ui, { wrapper: MotionHarness, ...options });
}
// Test harness for overlays: Motion's features with animations skipped, and the browser parts jsdom lacks for Radix.
