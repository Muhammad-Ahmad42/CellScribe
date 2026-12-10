"use client";

import Link from "next/link";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { chevronRightGlyph, statusUnknownGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { displayName } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import { useCellForecast } from "../hooks/use-cell-page-reads";
import { fill } from "../lib/cell-page-figures";
import type { CellDetail } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageCapacityTrend } from "./cell-page-capacity-trend";
import { CellPageChartSkeleton } from "./cell-page-chart-skeleton";

type CellPageCapacityProps = {
  workspaceId: string;
  cell: CellDetail;
  words: CellPageWords;
  access: PartErrorWords;
};

export function CellPageCapacity({
  workspaceId,
  cell,
  words,
  access,
}: CellPageCapacityProps) {
  const own = words.capacity;
  const read = useCellForecast(workspaceId, cell.id, true);
  const { resource } = read;
  const row = resource.data?.data[0] ?? null;
  const name = displayName(cell.name);
  const groups = cell.groups.map((group) => displayName(group.name)).join(", ");
  const meta = fill(own.meta, {
    site: cell.site?.code ?? words.dash,
    band: cell.band ?? words.dash,
    groups,
  });
  if (resource.status === "error") {
    return (
      <PartError
        title={own.error}
        error={resource.error}
        access={access}
        onRetry={read.retry}
      />
    );
  }
  const projected = row !== null && row.reason !== "not_enough_history";
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-loose">
      <section aria-label={name}>
        <div className="flex flex-col gap-1">
          <CardHead title={name} />
          <span className="text-meta text-text-muted">{meta}</span>
        </div>
        {!resource.data ? (
          <CellPageChartSkeleton />
        ) : projected ? (
          <CellPageCapacityTrend row={row} words={words} access={access} />
        ) : (
          <div className="flex flex-col items-start gap-2">
            <Pill tone="outline" icon={statusUnknownGlyph}>
              {own.notEnoughTitle}
            </Pill>
            <p className="text-meta text-text-muted">
              {fill(own.notEnoughLine, { cell: name })}
            </p>
          </div>
        )}
        <Button
          asChild
          kind="tertiary"
          size="sm"
          trailingIcon={chevronRightGlyph}
          className="-ms-3 self-start"
        >
          <Link
            href={hrefFor(
              "network.forecasts",
              { workspaceId },
              { cell: String(cell.id) },
            )}
          >
            {own.open}
          </Link>
        </Button>
      </section>
    </Card>
  );
}
// D5's Capacity (D5 §4, D8 §4): D8's trend card for this cell, or its not-enough-history form, and "Open the capacity forecast".
