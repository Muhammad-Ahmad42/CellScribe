"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import {
  healthTrendData,
  healthTrendLabel,
  healthTrendLine,
  healthTrendTable,
} from "../lib/service-health-trend";
import type { ServiceHealthWords } from "../lib/service-health-words";
import type { DataHealthTrend } from "../schemas/service-health-schema";
import { ServiceHealthChart } from "./service-health-chart";
import { ServiceHealthChartSkeleton } from "./service-health-chart-skeleton";
import { ServiceHealthLink } from "./service-health-link";

type ServiceHealthTrendProps = {
  workspaceId: string;
  trend: DataHealthTrend;
  words: ServiceHealthWords;
  access: PartErrorWords;
};

export function ServiceHealthTrend(props: ServiceHealthTrendProps) {
  const { workspaceId, trend, words, access } = props;
  const loadId = trend.latest_load_id;
  return (
    <>
      <p className="text-secondary text-text-muted">
        {fillTemplate(words.trend.line, { threshold: trend.threshold })}
      </p>
      <ServiceHealthChart
        title={words.trend.error}
        access={access}
        waiting={<ServiceHealthChartSkeleton />}
        chart={{
          label: healthTrendLabel(trend, words.trend),
          data: healthTrendData(trend),
          legend: { line: words.trend.legend },
          table: healthTrendTable(trend, words.trend, words.dash),
        }}
      />
      <p className="text-secondary">{healthTrendLine(trend, words.trend)}</p>
      {loadId ? (
        <ServiceHealthLink
          href={hrefFor("analyses.dataHealth", { workspaceId, loadId })}
          capability="loads.read"
        >
          {words.trend.link}
        </ServiceHealthLink>
      ) : null}
    </>
  );
}
// J21's Data health card body (J21 §4): the threshold line, the 14-day chart with its table view, the line under it and the link.
