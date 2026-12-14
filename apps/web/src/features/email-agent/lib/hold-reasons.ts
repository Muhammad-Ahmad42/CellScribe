import {
  circleXGlyph,
  type Glyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";

import type { HoldReason } from "../schemas/quarantine-schema";

type ReasonLook = { tone: "critical" | "warning"; icon: Glyph };

const WARNINGS: ReadonlySet<HoldReason> = new Set([
  "unknown_type",
  "scan_unavailable",
]);

export function reasonLook(reason: HoldReason): ReasonLook {
  return WARNINGS.has(reason)
    ? { tone: "warning", icon: triangleAlertGlyph }
    : { tone: "critical", icon: circleXGlyph };
}
// The Pill of a hold reason (F7 §8.1): critical with the circle and cross, or warning with the triangle for no known type or no scan.
