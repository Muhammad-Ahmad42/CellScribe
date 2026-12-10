import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { statusUnknownGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { reasonText } from "../lib/forecast-text";
import type { ForecastWords } from "../lib/forecast-words";
import type { Forecast } from "../schemas/forecast-schema";
import { ForecastDash } from "./forecast-dash";

type ForecastNoProjectionProps = { row: Forecast; words: ForecastWords };

export function ForecastNoProjection({
  row,
  words,
}: ForecastNoProjectionProps) {
  const reason = reasonText(row, words);
  if (row.reason !== "not_enough_history") {
    return <ForecastDash dash={words.dash} reason={reason} />;
  }
  return (
    <DeferredTooltip content={reason}>
      <span tabIndex={0} className="rounded-full focus-visible:focus-ring">
        <Pill tone="outline" icon={statusUnknownGlyph}>
          {words.notEnoughPill}
        </Pill>
        <VisuallyHidden>{reason}</VisuallyHidden>
      </span>
    </DeferredTooltip>
  );
}
// A row with no projection (D8 §8): a dash with "Not heading for its limit" or "No data since …", or the outline "Not enough data".
