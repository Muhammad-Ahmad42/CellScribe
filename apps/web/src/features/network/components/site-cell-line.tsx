"use client";

import Link from "next/link";

import { ActionButton } from "@/components/ui/action-button";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { NetworkHealthWords } from "../lib/network-health-words";
import type { SiteCell } from "../schemas/network-health-schema";
import { SiteStatePill } from "./site-state-pill";

type SiteCellLineProps = {
  workspaceId: string;
  cell: SiteCell;
  words: NetworkHealthWords;
  canPreview: boolean;
  onPreview: (issueId: string) => void;
};

export function SiteCellLine(props: SiteCellLineProps) {
  const { workspaceId, cell, words, canPreview } = props;
  const { sites } = words;
  const issue = cell.top_issue_id;
  return (
    <li
      className="flex flex-wrap items-center gap-x-2 gap-y-1 py-1"
      data-site-cell={cell.id}
    >
      <Link
        href={hrefFor("network.cell", {
          workspaceId,
          cellId: String(cell.id),
        })}
        aria-label={fillTemplate(words.heatmap.openCell, { cell: cell.name })}
        className="rounded-sm font-medium text-primary-text hover:underline focus-visible:focus-ring"
      >
        {cell.name}
      </Link>
      <span className="text-meta text-text-muted">
        {cell.band ?? words.dash}
      </span>
      <SiteStatePill state={cell.state} words={words} />
      {issue ? (
        <ActionButton
          kind="tertiary"
          size="sm"
          className="ms-auto"
          aria-label={fillTemplate(sites.previewLabel, { cell: cell.name })}
          data-preview-issue={issue}
          allowed={canPreview}
          reason={sites.previewNeeds}
          onClick={() => props.onPreview(issue)}
        >
          {sites.previewIssue}
        </ActionButton>
      ) : null}
    </li>
  );
}
// A cell in an open site (D6 §4): its name as a link to D5, its band, its state, and "Preview issue" when it has one (O16).
