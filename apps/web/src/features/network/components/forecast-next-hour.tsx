import { fillTemplate } from "@/lib/format";

import type { ForecastWords } from "../lib/forecast-words";
import type { CongestionState } from "../schemas/forecast-schema";
import { ForecastDash } from "./forecast-dash";
import { ForecastRisk } from "./forecast-risk";

type ForecastNextHourProps = {
  risk: { now: CongestionState; next: CongestionState } | null;
  words: ForecastWords;
  line?: boolean;
};

export function ForecastNextHour({
  risk,
  words,
  line = true,
}: ForecastNextHourProps) {
  if (!risk) {
    return <ForecastDash dash={words.dash} reason={words.reasons.hourly} />;
  }
  const now = fillTemplate(words.riskNow, {
    state: words.risk[risk.now].toLowerCase(),
  });
  return (
    <span className="inline-flex flex-col items-start gap-stack-tight">
      <ForecastRisk state={risk.next} words={words} />
      {line ? <span className="text-meta text-text-muted">{now}</span> : null}
    </span>
  );
}
// D8's next-hour risk (D8 §8): the next hour's state over "now busy", or a dash with "Needs hourly data" on daily data.
