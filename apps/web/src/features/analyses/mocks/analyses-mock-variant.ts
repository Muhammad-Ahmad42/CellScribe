import { onMockControlsChanged } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";

import { ANALYSES_VARIANT_NAMES, type AnalysesVariant } from "./variants";

export const SOURCE = "analyses";

export function analysesVariant(): AnalysesVariant | null {
  const chosen = variantFor(SOURCE);
  return ANALYSES_VARIANT_NAMES.find((name) => name === chosen) ?? null;
}

export function pickFixture<T>(
  byVariant: Partial<Record<AnalysesVariant, T>>,
  fallback: T,
): T {
  const chosen = analysesVariant();
  return structuredClone((chosen && byVariant[chosen]) ?? fallback);
}

export const subscribeToControls = (listener: () => void) =>
  onMockControlsChanged(listener, SOURCE);
// Mock only: the analyses source's chosen variant, the fixture it picks, and the toolbar's change signal.
