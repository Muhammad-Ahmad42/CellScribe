"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";
import { hrefFor } from "@/lib/navigation";
import { useCan, useFlag } from "@/lib/session";

import { DataSourcesGatedLink } from "./data-sources-gated-link";
import {
  DataSourcesSitesBody,
  type SitesProps,
} from "./data-sources-sites-body";

export function DataSourcesSitesCard(props: SitesProps) {
  const { workspaceId, words } = props;
  const titleId = useId();
  const own = useFlag("sites_and_cells");
  const read = useCan("cells.read");
  const sites = words.sites;
  const body = own ? (
    <p className="flex flex-wrap items-center gap-x-3 text-secondary">
      <span>{sites.v1}</span>
      <DataSourcesGatedLink
        allowed={read}
        href={hrefFor("settings.sites", { workspaceId })}
        label={sites.openSites}
        reason={null}
      />
    </p>
  ) : (
    <DataSourcesSitesBody {...props} />
  );
  return (
    <Card
      asChild
      padding="screen"
      className="flex flex-col gap-approval-item-row"
    >
      <section aria-labelledby={titleId}>
        <div className="flex flex-col gap-1">
          <h2 id={titleId} className="text-card-heading">
            {sites.title}
          </h2>
          {own ? null : (
            <p className="text-secondary text-text-muted">{sites.line}</p>
          )}
        </div>
        {body}
      </section>
    </Card>
  );
}
// J7's "Sites and cells" section (J7 §4, §8): the MVP's site upload, or at V1 one line and "Open sites and cells" to J9.
