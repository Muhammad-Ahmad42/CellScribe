"use client";

import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { fillTemplate } from "@/lib/format";
import { useWorkspace } from "@/lib/session";

import { useKpiSummary } from "../hooks/use-network";
import type { AnalysesWords } from "../lib/analyses-words";
import { KpiCard } from "./kpi-card";
import { KpiGridSkeleton } from "./kpi-grid-skeleton";

export type KeyKpisSectionProps = {
  workspaceId: string;
  words: AnalysesWords["kpis"];
  access: AccessWords;
};

export function KeyKpisSection({
  workspaceId,
  words,
  access,
}: KeyKpisSectionProps) {
  const { resource, retry } = useKpiSummary(workspaceId);
  const workspace = useWorkspace(workspaceId)?.name ?? "";
  const headingId = useId();
  if (resource.error?.kind === "permission") return null;
  if (resource.status === "empty") return null;
  const kpis = resource.data?.data;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} className="text-section-heading ground-text">
        {fillTemplate(words.heading, { workspace })}
      </h2>
      {resource.status === "error" ? (
        <PartError
          title={words.error}
          error={resource.error}
          access={access}
          onRetry={retry}
        />
      ) : kpis ? (
        <div className="grid grid-fit-kpi-grid gap-6">
          {kpis.map((kpi) => (
            <KpiCard key={kpi.kpi_code} kpi={kpi} words={words} />
          ))}
        </div>
      ) : (
        <KpiGridSkeleton />
      )}
    </section>
  );
}
// D1's "Key KPIs · North region" (V1): four KPI cards in an auto-fit grid, with its own skeleton and error; its chunk gates it.
