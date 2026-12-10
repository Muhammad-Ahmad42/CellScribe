import { checkGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { SeverityPill } from "@/components/ui/severity-pill";

import type { NetworkHealthWords } from "../lib/network-health-words";
import type { CellState } from "../schemas/network-health-schema";

type SiteStatePillProps = {
  state: CellState;
  words: NetworkHealthWords;
};

export function SiteStatePill({ state, words }: SiteStatePillProps) {
  const { legend } = words.map;
  if (state === "normal") {
    return (
      <Pill tone="success" icon={checkGlyph} size="sm" ground>
        {legend.normal}
      </Pill>
    );
  }
  if (state === "no_data") {
    return (
      <Pill tone="outline" size="sm">
        {legend.no_data}
      </Pill>
    );
  }
  return <SeverityPill severity={state} words={legend} size="sm" ground />;
}
// A cell's or a site's state as a pill (D6 §6): Critical, Major, Minor with icons, "Within normal" with a check, "No data" outlined.
