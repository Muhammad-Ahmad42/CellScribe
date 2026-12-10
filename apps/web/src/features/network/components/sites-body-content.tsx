"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";

import type { SitesCellsView } from "../hooks/use-sites-cells";
import type { SitesQueryView } from "../hooks/use-sites-query";
import { sitesRowOf } from "../lib/sites-view";
import type { SitesWords } from "../lib/sites-words";
import { SitesCards } from "./sites-cards";
import { SitesEmpty } from "./sites-empty";
import { SitesFooter } from "./sites-footer";
import { SitesSkeleton } from "./sites-skeleton";
import { SitesTable } from "./sites-table";

export type SitesBodyProps = {
  workspaceId: string;
  words: SitesWords;
  access: AccessWords;
  cells: SitesCellsView;
  query: SitesQueryView;
  importReason: string | undefined;
  correctReason: string | undefined;
  onImport: () => void;
};

export function SitesBodyContent(props: SitesBodyProps) {
  const { workspaceId, words, access, cells, query } = props;
  const { resource, more } = cells;
  if (resource.status === "error") {
    const { error } = resource;
    const title = words.errorTitle;
    return (
      <PartError
        nested
        className="m-4"
        {...{ title, error, access }}
        onRetry={cells.retry}
      />
    );
  }
  if (!resource.data) return <SitesSkeleton label={words.loading} />;
  if (resource.status === "empty") {
    return (
      <SitesEmpty
        words={words}
        search={query.filtered ? query.view.q : null}
        filtered={query.filtered}
        importReason={props.importReason}
        onImport={props.onImport}
        onClear={query.clear}
      />
    );
  }
  const rows = resource.data.items.map((row) => sitesRowOf(row, words));
  const shared = {
    workspaceId,
    rows,
    words,
    correctReason: props.correctReason,
  };
  return (
    <>
      <SitesTable {...shared} onCorrect={query.open} />
      <SitesCards {...shared} onCorrect={query.open} />
      {resource.data.nextCursor ? (
        <SitesFooter
          words={words}
          loading={more.status === "loading"}
          failed={more.status === "error"}
          onMore={cells.showMore}
        />
      ) : null}
    </>
  );
}
// Inside J9's table card (J9 §8): its error with Retry, five rows loading, the two empty states, or the table, the cards and "Show more".
