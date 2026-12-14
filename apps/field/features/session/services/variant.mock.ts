import type { SessionVariant } from "../lib/variants";

let current: SessionVariant = "standard";

export function currentVariant(): SessionVariant {
  return current;
}

export function setVariant(variant: SessionVariant): void {
  current = variant;
}
// The session fixture chosen in development, read by every session mock service.
