import { tokens } from "@cellscribe/tokens";
import { getTranslations } from "next-intl/server";

import { ChartLegend } from "@/components/data-viz/chart-legend";
import { Card } from "@/components/ui/card";

const AREA =
  "28,59 54.8,57.6 81.5,60.4 108.3,58.2 135.1,57 161.8,59.8 188.6,60.8 215.4,58.4 242.2,84 268.9,105 295.7,97.4 322.5,70.2 349.2,60 376,57.8 376,128 28,128";
const LINE =
  "28,59 54.8,57.6 81.5,60.4 108.3,58.2 135.1,57 161.8,59.8 188.6,60.8 215.4,58.4 242.2,84 268.9,105 295.7,97.4 322.5,70.2 349.2,60 376,57.8";
const COMPARISON =
  "28,62.8 54.8,61.8 81.5,63.2 108.3,62.2 135.1,61.4 161.8,62.6 188.6,63.6 215.4,62.4 242.2,62 268.9,63 295.7,62.2 322.5,61.6 349.2,62.8 376,62.2";
const GRID_ROWS = [48, 88, 128];
const AXIS = "fill-text-muted text-axis";
const MARK_LINE =
  "block h-(--doc-colour-legend-line-height) w-(--doc-colour-legend-line-width) rounded-(--doc-colour-legend-line-height)";
const MARK_DASH =
  "block h-0 w-(--doc-colour-legend-line-width) border-t-(length:--doc-colour-legend-line-height) border-dashed border-series-2";
const MARK_BOX =
  "block size-(--doc-colour-legend-box) rounded-(--doc-colour-legend-radius) shadow-[inset_0_0_0_var(--spacing-hairline)_var(--color-border)]";

export async function ColourChart() {
  const t = await getTranslations("gallery.colour.chart");
  const legend = [
    { key: "line", mark: `${MARK_LINE} bg-accent`, label: t("legend.line") },
    {
      key: "comparison",
      mark: MARK_DASH,
      label: t("legend.comparison"),
    },
    { key: "band", mark: `${MARK_BOX} bg-band`, label: t("legend.band") },
    {
      key: "episode",
      mark: `${MARK_BOX} bg-episode`,
      label: t("legend.episode"),
    },
  ];
  return (
    <Card className="flex flex-col gap-3">
      <svg
        viewBox="0 0 384 150"
        width="100%"
        className="block h-(--doc-colour-chart-height) overflow-visible"
        role="img"
        aria-label={t("label")}
      >
        {GRID_ROWS.map((y) => (
          <line
            key={y}
            className="stroke-grid"
            strokeWidth={tokens.chart.grid}
            x1={28}
            y1={y}
            x2={376}
            y2={y}
          />
        ))}
        <rect className="fill-band" x={28} y={48} width={348} height={20} />
        <rect className="fill-episode" x={229} y={8} width={80} height={120} />
        <polygon className="fill-accent-soft stroke-none" points={AREA} />
        <polyline
          className="fill-none stroke-series-2"
          strokeWidth={tokens.chart.comparison}
          strokeDasharray={tokens.chart.comparisonDash.join(" ")}
          points={COMPARISON}
        />
        <polyline
          className="fill-none stroke-accent"
          strokeWidth={tokens.chart.lineTrend}
          strokeLinejoin="round"
          strokeLinecap="round"
          points={LINE}
        />
        <circle
          className="fill-accent stroke-surface-1"
          strokeWidth={tokens.chart.dotRing}
          cx={268.9}
          cy={105}
          r={4}
        />
        <text className={AXIS} x={0} y={52}>
          {t("axis.high")}
        </text>
        <text className={AXIS} x={0} y={92}>
          {t("axis.low")}
        </text>
        <text className="fill-text text-axis font-medium" x={276} y={120}>
          {t("axis.dip")}
        </text>
        <text className={AXIS} x={28} y={146}>
          {t("axis.start")}
        </text>
        <text className={AXIS} x={188.6} y={146} textAnchor="middle">
          {t("axis.middle")}
        </text>
        <text className={AXIS} x={376} y={146} textAnchor="end">
          {t("axis.end")}
        </text>
      </svg>
      <ChartLegend className="gap-x-4" items={legend} />
    </Card>
  );
}
// The Data on charts card of the Colour board: the KPI line, normal range, last week and an episode, with its legend.
