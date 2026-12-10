import { Pill } from "@/components/ui/pill";

import { RESULT_LOOK } from "../lib/verification-looks";
import type { VerificationResult } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";

type VerificationResultPillProps = {
  result: VerificationResult;
  words: VerificationWords;
};

export function VerificationResultPill({
  result,
  words,
}: VerificationResultPillProps) {
  const look = RESULT_LOOK[result];
  return (
    <Pill size="sm" tone={look.tone} icon={look.icon}>
      {words.results[result]}
    </Pill>
  );
}
// A KPI's, a cell's or a point's result (D10 §8, Q3): its icon and word, as improved, held, worse within or beyond tolerance, or too few.
