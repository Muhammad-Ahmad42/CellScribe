import { getTranslations } from "next-intl/server";

import { Heatmap } from "@/components/data-viz/heatmap";
import { HealthRing } from "@/components/data-viz/health-ring";
import { TrendChart } from "@/components/data-viz/trend-chart";
import { Card } from "@/components/ui/card";

import { doc } from "../doc-styles";
import {
  HEATMAP_ROWS,
  HEATMAP_TABLE_ROWS,
  TREND_DATA,
  TREND_ROWS,
} from "./chart-data";

export async function DataSection() {
  const t = await getTranslations("gallery.additions.data");
  return (
    <div className="grid grid-cols-2 gap-6">
      <Card className="flex flex-col gap-3">
        <h3 className={doc.h3}>{t("trend.title")}</h3>
        <TrendChart
          label={t("trend.label")}
          data={TREND_DATA}
          legend={{
            line: t("trend.line"),
            comparison: t("trend.comparison"),
            band: t("trend.band"),
            episode: t("trend.episode"),
          }}
          table={{
            caption: t("trend.caption"),
            columns: [t("trend.day"), t("trend.value")],
            rows: TREND_ROWS,
          }}
        />
      </Card>
      <div className="flex flex-col gap-6">
        <Card className="flex items-center gap-6">
          <HealthRing score={92} label={t("ring.high")} />
          <HealthRing score={58} label={t("ring.mid")} />
          <HealthRing score={0} label={t("ring.zero")} />
        </Card>
        <Card className="flex flex-col gap-3">
          <h3 className={doc.h3}>{t("heatmap.title")}</h3>
          <Heatmap
            label={t("heatmap.label")}
            rows={HEATMAP_ROWS}
            axis={{ start: t("heatmap.start"), end: t("heatmap.end") }}
            legend={{
              normal: t("heatmap.normal"),
              far: t("heatmap.far"),
              critical: t("heatmap.critical"),
            }}
            table={{
              caption: t("heatmap.caption"),
              columns: [t("heatmap.cell"), t("heatmap.days")],
              rows: HEATMAP_TABLE_ROWS,
            }}
          />
        </Card>
      </div>
    </div>
  );
}
// The additions page's chart group: the TrendChart with every mark, three HealthRing scores and the Heatmap.
