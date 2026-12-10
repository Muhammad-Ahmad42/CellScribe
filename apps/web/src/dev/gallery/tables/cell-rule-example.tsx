import type { ReactNode } from "react";

import { Sparkline } from "@/components/data-viz/sparkline";
import { Confidence } from "@/components/ui/confidence";

import { SPARK_DOMAIN, SPARKS } from "./spark-data";

export const RULES = [
  "figures",
  "missing",
  "confidence",
  "trend",
  "episode",
] as const;

type CellRuleExampleProps = {
  rule: (typeof RULES)[number];
  example: ReactNode;
  label: string;
};

export function CellRuleExample({
  rule,
  example,
  label,
}: CellRuleExampleProps) {
  const trend = SPARKS.nr0412;
  if (rule === "trend") {
    return (
      <span className="flex justify-end">
        <Sparkline
          values={trend.values}
          band={trend.band}
          area
          domain={SPARK_DOMAIN}
          size="kpi"
          weight="regular"
          label={label}
        />
      </span>
    );
  }
  if (rule === "confidence") {
    return (
      <span className="flex justify-end">
        <Confidence value={58}>
          <span className="tabular-nums">{example}</span>
        </Confidence>
      </span>
    );
  }
  const weight = rule === "episode" ? "font-semibold" : "font-medium";
  const figures = rule === "figures" ? "tabular-nums" : "";
  return <span className={`text-end ${weight} ${figures}`}>{example}</span>;
}
// One example of the Tables board's Cell rules: a figure, a dash, a confidence meter, a trend spark or the episode name.
