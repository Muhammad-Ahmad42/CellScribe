import Link from "next/link";

import { Button } from "@/components/ui/button";
import { statusUnknownGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { hrefFor } from "@/lib/navigation";

import { fill } from "../lib/cell-page-figures";
import type { CellPageWords } from "../lib/cell-page-words";

type CellPageNoNormalProps = {
  workspaceId: string;
  cell: string;
  gap: { days_available: number; days_needed: number };
  words: CellPageWords["kpi"];
  canSeeLoads: boolean;
};

export function CellPageNoNormal(props: CellPageNoNormalProps) {
  const { workspaceId, cell, gap, words, canSeeLoads } = props;
  return (
    <div className="flex flex-col items-start gap-2">
      <Pill tone="outline" icon={statusUnknownGlyph}>
        {words.noNormal}
      </Pill>
      <p className="text-meta text-text-muted">
        {fill(words.noNormalLine, {
          cell,
          have: gap.days_available,
          needed: gap.days_needed,
        })}
      </p>
      {canSeeLoads ? (
        <Button asChild kind="tertiary" size="sm" className="-ms-3">
          <Link href={hrefFor("analyses.list", { workspaceId })}>
            {words.seeMissing}
          </Link>
        </Button>
      ) : null}
    </div>
  );
}
// D5's not-enough-data form in the KPI card (D5 §8, 05 §11): "No normal yet", the days covered of those needed, and what is missing.
