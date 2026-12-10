"use client";

import { useId } from "react";

import { Button } from "@/components/ui/button";
import { fillTemplate, pluralTemplate } from "@/lib/format";

import { useFactRows } from "../hooks/use-fact-rows";
import type { FigureSourceWords } from "../lib/figure-source-words";
import type { Fact } from "../lib/worklist-types";
import { FactRowCards } from "./fact-row-cards";
import { FactRowsTable } from "./fact-rows-table";

type FigureSourceRowsProps = {
  workspaceId: string;
  fact: Fact;
  own: FigureSourceWords;
  zone: string;
  figure: string;
};

export function FigureSourceRows(props: FigureSourceRowsProps) {
  const { workspaceId, fact, own, zone, figure } = props;
  const state = useFactRows(workspaceId, fact);
  const headingId = useId();
  const { rows: words } = own;
  if (!fact.rows || fact.rows.removed_at) return null;
  const caption = fillTemplate(words.caption, { figure });
  const remaining = fillTemplate(words.moreName, {
    remaining: state.remaining,
  });
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 id={headingId} className="text-label tracking-label">
          {words.heading}
        </h3>
        <span className="text-meta text-text-muted tabular-nums">
          {pluralTemplate(words.count, state.total)}
        </span>
      </div>
      <FactRowsTable
        fact={fact}
        rows={state.rows}
        own={own}
        zone={zone}
        caption={caption}
      />
      <FactRowCards fact={fact} rows={state.rows} own={own} zone={zone} />
      {state.failed ? (
        <p role="alert" className="m-0 flex items-center gap-2 text-secondary">
          {words.failed}
          <Button
            kind="tertiary"
            size="sm"
            onClick={() => void state.loadMore()}
          >
            {words.retry}
          </Button>
        </p>
      ) : null}
      {state.hasMore && !state.failed ? (
        <Button
          kind="tertiary"
          size="sm"
          loading={state.loading}
          aria-label={remaining}
          className="self-start"
          onClick={() => void state.loadMore()}
        >
          {words.more}
        </Button>
      ) : null}
      <p role="status" className="sr-only">
        {state.added > 0
          ? fillTemplate(words.announce, { count: state.added })
          : null}
      </p>
    </section>
  );
}
// O5's source rows (O5 §4, §7): the count, the table or its phone cards, "Show more rows", and a failure that keeps the rows shown.
