import { Confidence } from "@/components/ui/confidence";
import { statusUnknownGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

type WorklistCauseProps = {
  kind: "confidence" | "short" | "missing";
  value?: number;
  cause?: string;
  level?: string;
  shortLabel: string;
  missing: string;
};

export function WorklistCause({
  kind,
  value = 0,
  cause,
  level,
  shortLabel,
  missing,
}: WorklistCauseProps) {
  if (kind === "missing") return missing;
  if (kind === "short") {
    return (
      <Pill tone="outline" icon={statusUnknownGlyph}>
        {shortLabel}
      </Pill>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 text-secondary whitespace-nowrap">
      <span className="font-medium">{cause}</span>
      <Confidence value={value}>
        <span className="text-text-muted tabular-nums">{level}</span>
      </Confidence>
    </span>
  );
}
// The Tables board's Likely cause cell: the cause with its confidence, Not enough data, or a dash when the value is missing.
