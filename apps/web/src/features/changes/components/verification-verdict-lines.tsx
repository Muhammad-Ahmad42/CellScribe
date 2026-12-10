import { Confidence } from "@/components/ui/confidence";
import { Pill } from "@/components/ui/pill";
import { statusUnknownGlyph } from "@/components/ui/icons";

import { fill, longDayTime } from "../lib/verification-figures";
import type { Verification } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";

type VerificationVerdictLinesProps = {
  verification: Verification;
  zone: string;
  words: VerificationWords;
};

function sureLine({ verification, words }: VerificationVerdictLinesProps) {
  const { confidence, counts } = verification;
  if (!confidence) {
    const line = fill(words.verdict.notEnoughLine, {
      count: counts.kpis_not_enough_data,
      total: counts.kpis,
    });
    return (
      <div className="flex flex-col items-start gap-2">
        <Pill tone="outline" icon={statusUnknownGlyph}>
          {words.states.not_enough_data}
        </Pill>
        <span className="text-meta text-text-muted">{line}</span>
      </div>
    );
  }
  const values = { word: confidence.word, pct: confidence.pct };
  return (
    <div className="flex items-center justify-between gap-3 text-secondary">
      <span className="text-text-muted">{words.verdict.howSure}</span>
      <span
        role="img"
        aria-label={fill(words.verdict.confidenceSpoken, values)}
      >
        <Confidence value={confidence.pct} aria-hidden="true">
          <span className="tabular-nums">
            {fill(words.verdict.confidence, values)}
          </span>
        </Confidence>
      </span>
    </div>
  );
}

function linesOf({ verification, zone, words }: VerificationVerdictLinesProps) {
  const { verdict } = words;
  const target = verification.kpis.find((row) => row.role === "target");
  const { counts } = verification;
  return [
    [
      verdict.targetLabel,
      target
        ? fill(verdict.targetValue, {
            kpiName: target.kpi.name,
            result: words.results[target.result],
          })
        : verdict.noneSet,
    ],
    [
      verdict.guardsLabel,
      fill(verdict.guardsValue, {
        held: counts.guards_within_tolerance,
        worse: counts.guards_beyond_tolerance,
      }),
    ],
    [
      verdict.fieldLabel,
      verification.field_result ? verdict.fieldJoined : verdict.fieldNone,
    ],
    [
      verdict.judgedLabel,
      fill(verdict.judgedValue, longDayTime(verification.decided_at, zone)),
    ],
  ] as const;
}

export function VerificationVerdictLines(props: VerificationVerdictLinesProps) {
  return (
    <>
      {sureLine(props)}
      <dl className="flex flex-col gap-2 text-secondary">
        {linesOf(props).map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="text-text-muted">{label}</dt>
            <dd className="text-end tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
// The Verdict card's lines (D10 §8): how sure as a word, percentage and meter, or too few samples, then four label and value lines.
