import { BannerGround } from "@/components/feedback/banner-ground";
import { StaleBanner } from "@/components/feedback/stale-banner";
import { Banner } from "@/components/ui/banner";
import { infoGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import {
  fillTemplate,
  formatClock,
  formatDayWithYear,
  formatInstantDayWithYear,
  pluralTemplate,
} from "@/lib/format";

import type { ForecastWords } from "../lib/forecast-words";
import type { ForecastList } from "../store/forecasts-store";

type ForecastBannersProps = {
  list: ForecastList;
  zone: string;
  words: ForecastWords;
};

export function ForecastBanners({ list, zone, words }: ForecastBannersProps) {
  const { stale, partial, granularity, as_of_day: day } = list;
  if (!stale && !partial && granularity === "hourly") return null;
  return (
    <div className="flex flex-col gap-3">
      {stale ? (
        <BannerGround>
          <StaleBanner lead={words.stale.lead}>
            {fillTemplate(words.stale.body, {
              day: day ? formatDayWithYear(day) : words.dash,
              lastDay: formatInstantDayWithYear(stale.last_file_at, zone),
              time: formatClock(stale.last_file_at, zone),
              zone,
            })}
          </StaleBanner>
        </BannerGround>
      ) : null}
      {partial ? (
        <BannerGround>
          <Banner tone="warning" icon={triangleAlertGlyph}>
            <span>
              <strong className="font-semibold">
                {pluralTemplate(words.partial.lead, partial.missing_cells)}
              </strong>{" "}
              {words.partial.body}
            </span>
          </Banner>
        </BannerGround>
      ) : null}
      {granularity === "daily" ? (
        <BannerGround>
          <Banner tone="info" compact icon={infoGlyph}>
            <span>
              <strong className="font-semibold">{words.daily.lead}</strong>{" "}
              {words.daily.body}
            </span>
          </Banner>
        </BannerGround>
      ) : null}
    </div>
  );
}
// D8's banners (D8 §8), 12 apart: stale with the last file's day and time, the cells with no recent data, and daily data only.
