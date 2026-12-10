"use client";

import { useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { useZoneClock } from "@/lib/reads";

import { useSitesCells, useSitesGroups } from "../hooks/use-sites-cells";
import { useSitesImport } from "../hooks/use-sites-import";
import { useSitesQuery } from "../hooks/use-sites-query";
import { withheldReason } from "../lib/sites-view";
import type { SitesWords } from "../lib/sites-words";
import { SitesContent } from "./sites-content";
import { SitesEditorSlot } from "./sites-editor-slot";
import { SitesHeader } from "./sites-header";
import { SitesImportPanel } from "./sites-import-panel";

export type SitesPageProps = {
  workspaceId: string;
  words: SitesWords;
  access: AccessWords;
};

export function SitesPage({ workspaceId, words, access }: SitesPageProps) {
  const query = useSitesQuery();
  const cells = useSitesCells(workspaceId, query.filters);
  const groups = useSitesGroups(workspaceId);
  const zone = useZoneClock(workspaceId).zone;
  const [importing, setImporting] = useState(false);
  const imports = useSitesImport({
    workspaceId,
    words,
    onImported: cells.retry,
  });
  const { resource } = cells;
  if (showsInPlace(resource.error)) {
    const { error } = resource;
    return (
      <FailedInPlace {...{ workspaceId, error, access }} page={words.title} />
    );
  }
  const list = resource.data;
  const withheld = list?.withheld ?? [];
  const importReason = withheldReason(withheld, "import", words);
  const correctReason = withheldReason(withheld, "correct", words);
  const openImport = () => setImporting(true);
  const closeImport = () => {
    imports.clear();
    setImporting(false);
  };
  const row = list?.items.find((each) => each.id === query.cell) ?? null;
  const shared = { workspaceId, words, access };
  return (
    <>
      <SitesHeader
        words={words}
        zone={zone}
        allowed={list?.allowed.includes("import") ?? false}
        reason={importReason}
        onImport={openImport}
      />
      {importing ? (
        <SitesImportPanel words={words} view={imports} onClose={closeImport} />
      ) : null}
      <SitesContent
        {...shared}
        {...{ query, cells, groups, importReason, correctReason }}
        onImport={openImport}
      />
      <SitesEditorSlot
        {...shared}
        store={cells.store}
        row={row}
        groups={groups}
        onClose={query.close}
        onReload={() => {
          query.close();
          cells.retry();
        }}
      />
    </>
  );
}
// J9 Sites and cells (J9 §4): the header, the import panel while open, the search and table, the row editor, or A8 or A9 in place.
