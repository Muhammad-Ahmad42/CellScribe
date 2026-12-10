import {
  type Glyph,
  octagonAlertGlyph,
  statusMinorGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";

import type { SPARKS } from "./spark-data";

export type Severity = "critical" | "major" | "minor";

export type WorklistRowData = {
  key: keyof typeof SPARKS;
  severity: Severity;
  cause: "confidence" | "short" | "missing";
  confidence?: number;
  episode?: boolean;
  selected?: boolean;
  hover?: boolean;
};

export const SEVERITY: Record<
  Severity,
  { tone: "critical" | "warning" | "neutral"; icon: Glyph }
> = {
  critical: { tone: "critical", icon: octagonAlertGlyph },
  major: { tone: "warning", icon: triangleAlertGlyph },
  minor: { tone: "neutral", icon: statusMinorGlyph },
};

export const WORKLIST: readonly WorklistRowData[] = [
  {
    key: "episode",
    severity: "critical",
    cause: "confidence",
    confidence: 82,
    episode: true,
  },
  {
    key: "nr0412",
    severity: "critical",
    cause: "confidence",
    confidence: 82,
    selected: true,
  },
  {
    key: "nr0388",
    severity: "major",
    cause: "confidence",
    confidence: 58,
    selected: true,
  },
  { key: "nr0291", severity: "major", cause: "confidence", confidence: 64 },
  { key: "nr0107", severity: "major", cause: "short", hover: true },
  { key: "nr0614", severity: "minor", cause: "confidence", confidence: 34 },
  { key: "nr0533", severity: "minor", cause: "missing" },
];
// The Tables board's worklist rows: the episode, two selected cells, one pinned in hover, one short of data and one missing a value.
