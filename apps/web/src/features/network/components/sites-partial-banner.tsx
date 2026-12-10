import { Banner } from "@/components/ui/banner";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { pluralTemplate } from "@/lib/format";

import type { SitesWords } from "../lib/sites-words";

type SitesPartialBannerProps = { count: number; words: SitesWords };

export function SitesPartialBanner({ count, words }: SitesPartialBannerProps) {
  const { partial } = words;
  const lead = pluralTemplate(
    { one: partial.leadOne, other: partial.leadOther },
    count,
  );
  return (
    <Banner tone="warning" icon={triangleAlertGlyph}>
      <strong className="me-1 font-semibold">{lead}</strong>
      {partial.line}
    </Banner>
  );
}
// J9's partial data (J9 §8): "{n} cells have no site." above the table, with what that stops.
