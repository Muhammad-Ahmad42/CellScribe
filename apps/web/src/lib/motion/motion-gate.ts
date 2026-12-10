import { watchPress } from "./press";

const WAKERS = [
  "pointerdown",
  "pointermove",
  "keydown",
  "touchstart",
  "wheel",
] as const;

let woken: Promise<void> | null = null;
let release: () => void = () => undefined;

export function motionWoken(): Promise<void> {
  woken ??= new Promise<void>((resolve) => {
    watchPress();
    release = () => {
      for (const name of WAKERS)
        window.removeEventListener(name, release, true);
      resolve();
    };
    for (const name of WAKERS) {
      window.addEventListener(name, release, { capture: true, passive: true });
    }
  });
  return woken;
}

export function wakeMotion() {
  void motionWoken();
  release();
}
// When Motion's features may load (P147): on the person's first pointer, key, touch or wheel, or when a part must move unasked.
