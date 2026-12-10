"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Skeleton } from "@/components/ui/skeleton";

import { useSiteImport } from "../hooks/use-data-sources";
import type { DataSourcesWords } from "../lib/data-sources-words";
import { DataSourcesRejects } from "./data-sources-rejects";
import { DataSourcesSiteUpload } from "./data-sources-site-upload";
import { DataSourcesSitesRows } from "./data-sources-sites-rows";

export type SitesProps = {
  workspaceId: string;
  zone: string;
  words: DataSourcesWords;
  access: AccessWords;
  announce: (message: string) => void;
};

export function DataSourcesSitesBody(props: SitesProps) {
  const { workspaceId, zone, words, access } = props;
  const read = useSiteImport(workspaceId, true);
  const { status, data, error } = read.resource;
  if (status === "error") {
    const title = words.sites.error;
    return (
      <PartError nested {...{ title, error, access }} onRetry={read.retry} />
    );
  }
  if (!data) return <Skeleton className="h-skeleton-block" />;
  const last = data.data[0];
  const rejected = last && (last.rows_rejected ?? 0) > 0 ? last : null;
  return (
    <>
      <DataSourcesSitesRows page={data} zone={zone} words={words} />
      <DataSourcesSiteUpload {...props} onImported={read.refresh} />
      {rejected ? (
        <DataSourcesRejects
          key={rejected.id}
          workspaceId={workspaceId}
          importId={rejected.id}
          words={words}
        />
      ) : null}
    </>
  );
}
// The body of "Sites and cells" (J7 §8): its rows, the upload and the last import's rejected rows, or its own error with Retry.
