"use client";

import { FilterBar } from "@/components/ui/filter-bar";
import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FilterSelect } from "@/components/ui/filter-select";
import { Skeleton } from "@/components/ui/skeleton";
import { pluralTemplate } from "@/lib/format";

import { useComplianceCells } from "../hooks/use-compliance-cells";
import type { ComplianceWords } from "../lib/compliance-words";
import type { PackKpi } from "../schemas/compliance-pack-schema";
import { ComplianceCellsTable } from "./compliance-cells-table";

type ComplianceCellsCardProps = {
  workspaceId: string;
  packId: string;
  kpis: readonly PackKpi[];
  kpi: number | null;
  words: ComplianceWords;
  access: AccessWords;
  onKpi: (slot: number) => void;
};

export function ComplianceCellsCard(props: ComplianceCellsCardProps) {
  const { workspaceId, packId, kpis, kpi, words, access, onKpi } = props;
  const headingId = useId();
  const cells = useComplianceCells(workspaceId, packId, kpi, words);
  const { resource } = cells;
  const slot = resource.data?.slot ?? kpi ?? kpis[0]?.slot ?? 0;
  const shown = kpis.find((each) => each.slot === slot);
  const options = kpis.map((each) => ({
    value: String(each.slot),
    label: each.kpi.name,
  }));
  return (
    <Card asChild padding="screen" className="flex flex-col gap-3">
      <section
        aria-labelledby={headingId}
        aria-busy={resource.status === "loading"}
      >
        <h2 id={headingId} className="text-card-heading font-semibold">
          {words.cells.title}
        </h2>
        <FilterBar>
          <FilterSelect
            label={words.cells.kpiGroup}
            options={options}
            value={String(slot)}
            onValueChange={(value) => onKpi(Number(value))}
          />
        </FilterBar>
        {resource.status === "error" ? (
          <PartError
            nested
            title={words.errors.cells}
            error={resource.error}
            access={access}
            onRetry={cells.retry}
          />
        ) : resource.data && shown ? (
          <>
            <ComplianceCellsTable
              workspaceId={workspaceId}
              rows={resource.data.rows}
              unit={shown.kpi.unit}
              words={words}
            />
            <div className="flex items-center justify-between gap-3 text-meta text-text-muted">
              <span>
                {pluralTemplate(words.cells.showing, resource.data.total, {
                  shown: resource.data.rows.length,
                })}
              </span>
              {resource.data.nextCursor ? (
                <Button
                  kind="tertiary"
                  size="sm"
                  loading={cells.loadingMore}
                  onClick={cells.showMore}
                >
                  {words.cells.more}
                </Button>
              ) : null}
            </div>
          </>
        ) : (
          <Skeleton className="h-skeleton-block w-full" />
        )}
      </section>
    </Card>
  );
}
// G3's Cells card (G3 §4): a KPI dropdown, the cells pulling its average down ten at a time, and its own error with Retry.
