"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { hrefFor } from "@/lib/navigation";
import { useFlag } from "@/lib/session";

import { fill } from "../lib/cell-page-figures";
import type { CellPageWords } from "../lib/cell-page-words";

type CellPageNoNeighboursProps = {
  workspaceId: string;
  name: string;
  words: CellPageWords["neighbours"];
};

export function CellPageNoNeighbours(props: CellPageNoNeighboursProps) {
  const { workspaceId, name, words } = props;
  const sites = useFlag("sites_and_cells", { workspaceId });
  return (
    <Card padding="screen" className="flex flex-col items-start gap-2">
      <span className="font-semibold">
        {fill(words.emptyTitle, { cell: name })}
      </span>
      <span className="text-meta text-text-muted">{words.emptyLine}</span>
      {sites ? (
        <Button asChild size="sm">
          <Link href={hrefFor("settings.sites", { workspaceId })}>
            {words.openSites}
          </Link>
        </Button>
      ) : null}
    </Card>
  );
}
// D5's empty neighbour list (D5 §8): no list for the cell yet, and "Open sites and cells" (J9) while its flag is on.
