import { useId } from "react";

import { Sparkline } from "@/components/data-viz/sparkline";
import { Card } from "@/components/ui/card";
import { octagonAlertGlyph } from "@/components/ui/icons";
import { SEVERITY_EDGE } from "@/components/ui/severity-pill";
import { Pill } from "@/components/ui/pill";
import { fillTemplate, formatFigure, fractionDigits } from "@/lib/format";

import type { AnalysesWords } from "../lib/analyses-words";
import { sparkDomain } from "../lib/spark-domain";
import type { KeyKpi } from "../schemas/network-schema";
import { KpiFigure } from "./kpi-figure";

type KpiCardProps = { kpi: KeyKpi; words: AnalysesWords["kpis"] };

function comparisonOf(kpi: KeyKpi, words: AnalysesWords["kpis"]) {
  const digits = kpi.value === null ? undefined : fractionDigits(kpi.value);
  const value = formatFigure(kpi.comparison.value, kpi.unit, digits);
  const template =
    kpi.comparison.kind === "target" ? words.target : words.normal;
  return fillTemplate(template, { value });
}

export function KpiCard({ kpi, words }: KpiCardProps) {
  const nameId = useId();
  const { severity, trend } = kpi;
  return (
    <Card
      asChild
      padding="screen"
      edge={severity ? SEVERITY_EDGE[severity] : "primary"}
    >
      <article aria-labelledby={nameId} className="flex flex-col gap-1">
        <span className="flex items-center justify-between gap-2">
          <span id={nameId} className="text-control">
            {kpi.kpi_name}
          </span>
          {severity === "critical" ? (
            <Pill tone="critical" icon={octagonAlertGlyph} size="sm">
              {words.critical}
            </Pill>
          ) : null}
        </span>
        <div className="mt-auto flex items-end justify-between gap-2">
          <span className="text-figure-lg whitespace-nowrap tabular-nums">
            <KpiFigure kpi={kpi} words={words} />
          </span>
          <Sparkline
            className="min-w-0 shrink"
            size="kpi"
            values={trend.values}
            band={trend.band ?? undefined}
            domain={sparkDomain(trend)}
            endDot={severity === "critical"}
            reveal
          />
        </div>
        <span className="text-secondary text-text-muted tabular-nums">
          {comparisonOf(kpi, words)}
        </span>
      </article>
    </Card>
  );
}
// A key KPI card (D1 §4.2, V1, P243): a status edge, its name and Critical pill, the figure with its sparkline, and its target or normal.
