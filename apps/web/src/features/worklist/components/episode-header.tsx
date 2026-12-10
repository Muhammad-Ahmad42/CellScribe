"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { SeverityPill } from "@/components/ui/severity-pill";
import { hrefFor } from "@/lib/navigation";

import { metaText } from "../lib/episode-lines";
import type { EpisodeDetail } from "../lib/episode-types";
import type { EpisodeWords } from "../lib/episode-words";

type EpisodeHeaderProps = {
  workspaceId: string;
  episode: EpisodeDetail;
  zone: string;
  words: EpisodeWords;
  action?: ReactNode;
};

export function EpisodeHeader({
  workspaceId,
  episode,
  zone,
  words,
  action,
}: EpisodeHeaderProps) {
  const { own, shared } = words;
  const crumbs = [
    {
      label: own.worklist,
      href: hrefFor("worklist.issues", { workspaceId }),
    },
    { label: episode.name },
  ];
  return (
    <PageHeader
      crumbs={<Breadcrumbs label={own.crumbs} items={crumbs} link={Link} />}
      title={episode.name}
      marksGap="wide"
      marks={
        <SeverityPill
          ground
          severity={episode.severity}
          words={shared.severity}
        />
      }
      description={metaText(episode, zone, own)}
      actions={action}
      className="max-tablet:[&>div:last-child]:w-full"
    />
  );
}
// D3's header (D3 §4): the crumbs to the worklist, the title with its severity, the meta line, and "Add to report" placed by the route.
