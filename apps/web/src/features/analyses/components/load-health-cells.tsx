"use client";

import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { Card } from "@/components/ui/card";
import { searchGlyph } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { fillTemplate } from "@/lib/format";

import { useCellSearch } from "../hooks/use-cell-search";
import type { useDataHealthQuery } from "../hooks/use-data-health-query";
import { useFailureToast } from "../hooks/use-failure-toast";
import { useLoadCells } from "../hooks/use-load-cells";
import { cellsExpectedOf } from "../lib/load-health-view";
import type { LoadHealthWords } from "../lib/load-health-words";
import type { LoadHealth } from "../schemas/load-health-schema";
import { LoadHealthCellsBody } from "./load-health-cells-body";
import { LoadHealthCellsFooter } from "./load-health-cells-footer";

type LoadHealthCellsProps = {
  workspaceId: string;
  loadId: string;
  load: LoadHealth;
  query: ReturnType<typeof useDataHealthQuery>;
  words: LoadHealthWords["cells"];
  access: AccessWords;
  onHeard: (line: string) => void;
};

export function LoadHealthCells(props: LoadHealthCellsProps) {
  const { workspaceId, loadId, load, query, words, access } = props;
  const titleId = useId();
  const cells = useLoadCells(workspaceId, loadId, query.find);
  const search = useCellSearch(query.find, query.search);
  const reason = load.withheld_actions.find((each) => each.action === "start");
  const may = {
    allowed: load.allowed_actions.includes("start"),
    reason: reason?.reason ?? null,
  };
  useFailureToast(cells.more.error, {
    message: words.moreFailed,
    retryLabel: words.retry,
    onRetry: cells.showMore,
  });
  const toggle = (cellId: number, name: string, included: boolean) => {
    query.leaveOut(cellId, !included);
    const line = included ? words.heardIn : words.heardOut;
    props.onHeard(fillTemplate(line, { cell: name }));
  };
  return (
    <Card asChild padding="none" className="flex flex-col overflow-hidden">
      <section
        aria-labelledby={titleId}
        aria-busy={cells.resource.status === "loading" || undefined}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 ps-card-inline pe-4 pt-card-head-start pb-3">
          <span className="flex flex-col">
            <h2 id={titleId} className="text-card-heading">
              {words.title}
            </h2>
            <span className="text-meta text-text-muted">{words.hint}</span>
          </span>
          <div className="w-full tablet:w-auto">
            <Input
              type="search"
              icon={searchGlyph}
              placeholder={words.find}
              aria-label={words.find}
              value={search.text}
              onChange={(event) => search.change(event.target.value)}
            />
          </div>
        </div>
        <LoadHealthCellsBody
          resource={cells.resource}
          words={words}
          access={access}
          expected={cellsExpectedOf(load)}
          find={query.find}
          excluded={query.excluded}
          may={may}
          onToggle={toggle}
          onClear={search.clear}
          onRetry={cells.retry}
        />
        <LoadHealthCellsFooter
          words={words}
          leftOut={query.excluded.length}
          allowed={may.allowed}
          hasMore={cells.resource.data?.nextCursor != null}
          loading={cells.more.status === "loading"}
          onIncludeAll={() => {
            query.includeAll();
            props.onHeard(words.heardAll);
          }}
          onMore={cells.showMore}
        />
      </section>
    </Card>
  );
}
// E4's Cells with findings (E4 §4): title, hint and search, the cells with their checkboxes, and the footer that counts those left out.
