"use client";

import type { SourceHandlers } from "../lib/data-sources-actions";
import type { DataSourcesWords } from "../lib/data-sources-words";
import type { SourcePage } from "../schemas/data-sources-schema";
import { DataSourcesMailboxCard } from "./data-sources-mailbox-card";
import { DataSourcesUploadCard } from "./data-sources-upload-card";

type ListProps = {
  workspaceId: string;
  page: SourcePage;
  zone: string;
  words: DataSourcesWords;
  handlers: SourceHandlers;
};

export function DataSourcesList(props: ListProps) {
  const { page, words } = props;
  const ordered = page.data.toSorted(
    (a, b) => Number(a.kind !== "mailbox") - Number(b.kind !== "mailbox"),
  );
  return (
    <ul aria-label={words.sourcesLabel} className="flex flex-col gap-4">
      {ordered.map((source) => {
        const unchecked = page.partial?.includes(source.kind) ?? false;
        const card = { ...props, source, unchecked };
        return source.kind === "mailbox" ? (
          <DataSourcesMailboxCard key={source.id} {...card} />
        ) : (
          <DataSourcesUploadCard key={source.id} {...card} />
        );
      })}
    </ul>
  );
}
// J7's sources (J7 §4): a list named "Sources", the mailbox first, each card marked unchecked when the API could not check its kind.
