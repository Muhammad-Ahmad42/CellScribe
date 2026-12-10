import { StaleBanner } from "@/components/feedback/stale-banner";
import { Banner } from "@/components/ui/banner";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import { dayTime } from "../lib/data-sources-view";
import type { DataSourcesWords } from "../lib/data-sources-words";
import type { SourcePage } from "../schemas/data-sources-schema";

type BannersProps = {
  page: SourcePage | null;
  conflict: boolean;
  zone: string;
  words: DataSourcesWords;
};

export function DataSourcesBanners({
  page,
  conflict,
  zone,
  words,
}: BannersProps) {
  const banners = words.banners;
  const stale = page?.stale;
  if (!stale && !page?.partial && !conflict) return null;
  return (
    <div className="flex flex-col gap-2">
      {conflict ? (
        <Banner tone="warning" icon={triangleAlertGlyph} role="alert">
          <strong className="font-semibold">{banners.conflictLead}</strong>{" "}
          {banners.conflict}
        </Banner>
      ) : null}
      {stale ? (
        <StaleBanner lead={banners.staleLead}>
          {fillTemplate(banners.stale, {
            date: dayTime(stale.last_file_at, zone),
            usual: stale.usual_at ?? words.rows.dash,
          })}
        </StaleBanner>
      ) : null}
      {page?.partial ? (
        <Banner tone="warning" icon={triangleAlertGlyph}>
          <strong className="font-semibold">{banners.partialLead}</strong>{" "}
          {banners.partial}
        </Banner>
      ) : null}
    </div>
  );
}
// J7's banner slot (J7 §8): a write that met a newer version, the stale file with its usual time, and sources that went unchecked.
