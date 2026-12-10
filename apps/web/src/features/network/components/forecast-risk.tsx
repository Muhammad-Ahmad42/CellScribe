import { octagonAlertGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import type { ForecastWords } from "../lib/forecast-words";
import type { CongestionState } from "../schemas/forecast-schema";

type ForecastRiskProps = { state: CongestionState; words: ForecastWords };

export function ForecastRisk({ state, words }: ForecastRiskProps) {
  const word = words.risk[state];
  if (state === "congested") {
    return (
      <Pill tone="critical" ground icon={octagonAlertGlyph}>
        {word}
      </Pill>
    );
  }
  if (state === "busy") {
    return (
      <Pill tone="warning" ground icon={triangleAlertGlyph}>
        {word}
      </Pill>
    );
  }
  return <span>{word}</span>;
}
// One congestion state (D8 §8, Q4): Congested critical with the octagon, Busy warning with the triangle, Normal a plain word.
