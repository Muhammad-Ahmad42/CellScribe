"use client";

import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { fillTemplate, pluralTemplate } from "@/lib/format";
import { useCan } from "@/lib/session";
import { mergeClasses } from "@/lib/styling/variants";

import type { NetworkHealthScreen } from "../hooks/use-network-health-screen";
import type { NetworkHealthWords } from "../lib/network-health-words";
import { HealthFooter } from "./health-footer";
import { SiteListBanner } from "./site-list-banner";
import { SiteListSkeleton } from "./site-list-skeleton";
import { SiteRow } from "./site-row";

type SiteListProps = {
  workspaceId: string;
  screen: NetworkHealthScreen;
  words: NetworkHealthWords;
  access: AccessWords;
  className?: string;
};

export function SiteList(props: SiteListProps) {
  const { workspaceId, screen, words, access, className } = props;
  const { sites, siteList, selection } = screen;
  const titleId = useId();
  const canPreview = useCan("issues.read");
  const { resource } = sites;
  const failed = resource.status === "error";
  return (
    <Card
      asChild
      padding="screen"
      className={mergeClasses("flex flex-col gap-3", className)}
    >
      <aside aria-labelledby={titleId} aria-busy={!siteList && !failed}>
        <div className="flex flex-col">
          <h2 id={titleId} className="text-card-heading">
            {words.sites.title}
          </h2>
          <span className="text-meta text-text-muted">
            {siteList
              ? pluralTemplate(words.sites.count, siteList.total)
              : null}
          </span>
        </div>
        {failed ? (
          <PartError
            nested
            title={words.states.error.sites}
            error={resource.error}
            access={access}
            onRetry={sites.retry}
          />
        ) : null}
        {!failed && !siteList ? <SiteListSkeleton /> : null}
        {!failed && siteList ? (
          <>
            {siteList.without_coordinates > 0 ? (
              <SiteListBanner
                {...{ workspaceId, words }}
                count={siteList.without_coordinates}
              />
            ) : null}
            <ul className="flex flex-col">
              {siteList.rows.map((site) => (
                <SiteRow
                  key={site.id}
                  {...{ workspaceId, site, words, canPreview }}
                  open={site.id === selection.openId}
                  onToggle={selection.toggle}
                  onPreview={screen.previewIssue}
                />
              ))}
            </ul>
            <HealthFooter
              showing={fillTemplate(words.sites.foot.showing, {
                shown: siteList.rows.length,
                total: siteList.total,
              })}
              words={words.sites.foot}
              more={sites.more}
              hasMore={Boolean(siteList.next_cursor)}
              onMore={sites.showMore}
            />
          </>
        ) : null}
      </aside>
    </Card>
  );
}
// D6's sites list (D6 §4): "Sites" and its count, the no-coordinates banner, a disclosure row per site worst first, and "Show more".
