import { Pill } from "@/components/ui/pill";

import type { GateRow } from "../lib/run-gate";
import { TimedText } from "./timed-text";

type GateCheckRowProps = { row: GateRow; zone: string; timeName: string };

export function GateCheckRow({ row, zone, timeName }: GateCheckRowProps) {
  const pill = row.icon ? (
    <Pill
      tone={row.tone === "critical" ? "critical" : "neutral"}
      icon={row.icon}
    >
      {row.word}
    </Pill>
  ) : (
    <Pill tone="outline">{row.word}</Pill>
  );
  return (
    <>
      <dt className="text-text-muted">{row.label}</dt>
      <dd className="m-0 flex flex-wrap items-center gap-inline-mark">
        {pill}
        {row.detail ? (
          <span className="wrap-anywhere text-text-muted">
            <TimedText line={row.detail} zone={zone} name={timeName} />
          </span>
        ) : null}
      </dd>
    </>
  );
}
// One gate check as a term and its value (F3 §8): its label in Mist, then its pill with an icon and a word, and what it found.
