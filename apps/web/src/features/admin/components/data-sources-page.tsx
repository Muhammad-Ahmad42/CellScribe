"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PartError } from "@/components/feedback/part-error";
import { useZoneClock } from "@/lib/reads";

import { useDataSources } from "../hooks/use-data-sources";
import { useDataSourcesActions } from "../hooks/use-data-sources-actions";
import type { DataSourcesWords } from "../lib/data-sources-words";
import { DataSourcesBanners } from "./data-sources-banners";
import { DataSourcesHeader } from "./data-sources-header";
import { DataSourcesList } from "./data-sources-list";
import { DataSourcesSitesCard } from "./data-sources-sites-card";
import { DataSourcesSkeleton } from "./data-sources-skeleton";

export type DataSourcesPageProps = {
  workspaceId: string;
  words: DataSourcesWords;
  access: AccessWords;
};

export function DataSourcesPage(props: DataSourcesPageProps) {
  const { workspaceId, words, access } = props;
  const read = useDataSources(workspaceId);
  const { zone } = useZoneClock(workspaceId);
  const page = read.resource.data;
  const actions = useDataSourcesActions({ ...props, store: read.store, page });
  const { error, status } = read.resource;
  if (showsInPlace(error) && !page) {
    return (
      <FailedInPlace {...{ workspaceId, error, access }} page={words.title} />
    );
  }
  const header = <DataSourcesHeader workspaceId={workspaceId} words={words} />;
  const title = words.error;
  const body = !page ? (
    status === "error" ? (
      <PartError {...{ title, error, access }} onRetry={read.retry} />
    ) : (
      <DataSourcesSkeleton label={words.loading} />
    )
  ) : null;
  if (!page) {
    return (
      <>
        {header}
        {body}
      </>
    );
  }
  return (
    <>
      {header}
      <DataSourcesBanners
        page={page}
        conflict={actions.conflict}
        {...{ zone, words }}
      />
      <DataSourcesList
        {...{ workspaceId, page, zone, words }}
        handlers={actions.handlers}
      />
      <DataSourcesSitesCard
        {...props}
        zone={zone}
        announce={actions.announce}
      />
      <p role="status" className="sr-only">
        {actions.status}
      </p>
    </>
  );
}
// J7 Data sources (J7 §4, §8): the header, banners, the mailbox and uploads cards and the site list; loading, its error, or A8 in place.
