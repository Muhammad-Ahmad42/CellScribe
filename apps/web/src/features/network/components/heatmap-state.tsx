"use client";

import { useRouter } from "next/navigation";

import { EmptyState } from "@/components/feedback/empty-state";
import { hrefFor } from "@/lib/navigation";
import { useCan, useFlag } from "@/lib/session";

import type { NetworkHealthWords } from "../lib/network-health-words";

export type HeatmapStateKind = "empty" | "noGroups" | "noMatch" | "groupGone";

type HeatmapStateProps = {
  workspaceId: string;
  kind: HeatmapStateKind;
  words: NetworkHealthWords;
  onShowAll: () => void;
  onClear: () => void;
};

export function HeatmapState(props: HeatmapStateProps) {
  const { workspaceId, kind, words, onShowAll, onClear } = props;
  const router = useRouter();
  const uploads = useCan("files.upload");
  const reads = useCan("cells.read");
  const flagged = useFlag("sites_and_cells");
  const sites = reads && flagged;
  const copy = words.states[kind];
  const go = (id: "analyses.uploads" | "settings.sites") => () =>
    router.push(hrefFor(id, { workspaceId }));
  const action = {
    empty: uploads ? go("analyses.uploads") : null,
    noGroups: sites ? go("settings.sites") : null,
    noMatch: onClear,
    groupGone: onShowAll,
  }[kind];
  const base = { title: copy.title, description: copy.line };
  if (!action) return <EmptyState {...base} />;
  return <EmptyState {...base} actionLabel={copy.action} onAction={action} />;
}
// D6's empty cards (D6 §8): no data yet, no groups, no match for the filters, and a group that no longer exists, each with its one action.
