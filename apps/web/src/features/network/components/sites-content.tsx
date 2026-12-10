"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { pluralTemplate } from "@/lib/format";

import type { SitesCellsView } from "../hooks/use-sites-cells";
import type { SitesQueryView } from "../hooks/use-sites-query";
import type { SitesWords } from "../lib/sites-words";
import type { Group } from "../schemas/sites-schema";
import { SitesBody } from "./sites-body";
import { SitesPartialBanner } from "./sites-partial-banner";
import { SitesSearch } from "./sites-search";

type SitesContentProps = {
  workspaceId: string;
  words: SitesWords;
  access: AccessWords;
  query: SitesQueryView;
  cells: SitesCellsView;
  groups: readonly Group[];
  importReason: string | undefined;
  correctReason: string | undefined;
  onImport: () => void;
};

export function SitesContent(props: SitesContentProps) {
  const { words, query, cells } = props;
  const list = cells.resource.data;
  const counts = list ? { cells: list.total, sites: list.siteCount } : null;
  const heard =
    list && query.filtered
      ? pluralTemplate(
          { one: words.search.matchOne, other: words.search.matchOther },
          list.total,
        )
      : "";
  return (
    <>
      <SitesSearch
        words={words}
        query={query}
        groups={props.groups}
        counts={counts}
      />
      {list && list.withoutSite > 0 ? (
        <SitesPartialBanner count={list.withoutSite} words={words} />
      ) : null}
      <SitesBody {...props} />
      <VisuallyHidden role="status">{heard}</VisuallyHidden>
    </>
  );
}
// J9's body (J9 §4.5, §4.6, §7): the search row, the "no site" banner, the table card, and "{count} cells match" said politely.
