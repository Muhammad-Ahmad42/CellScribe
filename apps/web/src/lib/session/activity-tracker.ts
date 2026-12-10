export const ACTIVITY_EVENTS = [
  "pointerdown",
  "pointermove",
  "keydown",
  "touchstart",
  "wheel",
] as const;

export interface ActivityEvent {
  readonly type: string;
  readonly isTrusted: boolean;
  readonly movementX?: number;
  readonly movementY?: number;
}

export function countsAsActivity(event: ActivityEvent): boolean {
  if (!event.isTrusted) return false;
  if (event.type !== "pointermove") return true;
  return (event.movementX ?? 0) !== 0 || (event.movementY ?? 0) !== 0;
}

const LISTEN = { capture: true, passive: true } as const;

export function trackActivity(
  onActive: () => void,
  onVisible: () => void,
  counts: (event: ActivityEvent) => boolean = countsAsActivity,
): () => void {
  if (typeof document === "undefined") return () => undefined;
  const active = (event: Event) => {
    if (document.visibilityState === "visible" && counts(event)) onActive();
  };
  const visible = () => {
    if (document.visibilityState === "visible") onVisible();
  };
  for (const name of ACTIVITY_EVENTS) {
    document.addEventListener(name, active, LISTEN);
  }
  document.addEventListener("visibilitychange", visible);
  return () => {
    for (const name of ACTIVITY_EVENTS) {
      document.removeEventListener(name, active, LISTEN);
    }
    document.removeEventListener("visibilitychange", visible);
  };
}
// Activity for the idle clock (06 §5): trusted pointer, key, wheel and touch gestures in a visible tab; code-made events never count.
