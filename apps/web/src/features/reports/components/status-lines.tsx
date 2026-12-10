import { Icon } from "@/components/ui/icon";

import type { StatusLine } from "../lib/report-view";

type StatusLinesProps = { lines: readonly StatusLine[] };

const TONES = {
  critical: "text-critical",
  warning: "font-medium text-warning",
  muted: "text-text-muted",
} as const;

export function StatusLines({ lines }: StatusLinesProps) {
  return (
    <>
      {lines.map((line) => (
        <span
          key={line.text}
          className={`flex items-center gap-stack-tight text-secondary tabular-nums ${TONES[line.tone]}`}
        >
          {line.icon ? <Icon glyph={line.icon} size="sm" /> : null}
          {line.text}
        </span>
      ))}
    </>
  );
}
// A report's sending lines (D1 §8, E6 §8): sent, held, building, failed or changed after sending, each with its icon where it warns.
