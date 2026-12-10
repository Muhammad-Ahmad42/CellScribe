"use client";

import { Icon } from "@/components/ui/icon";
import { chevronDownGlyph, chevronRightGlyph } from "@/components/ui/icons";
import { fillTemplate, pluralTemplate } from "@/lib/format";

import type { NetworkHealthWords } from "../lib/network-health-words";
import type { NetworkSite } from "../schemas/network-health-schema";
import { SiteCellLine } from "./site-cell-line";
import { SiteStatePill } from "./site-state-pill";

type SiteRowProps = {
  workspaceId: string;
  site: NetworkSite;
  open: boolean;
  words: NetworkHealthWords;
  canPreview: boolean;
  onToggle: (site: NetworkSite) => void;
  onPreview: (issueId: string) => void;
};

export function SiteRow(props: SiteRowProps) {
  const { site, open, words } = props;
  const { sites } = words;
  const placed = site.lat !== null && site.lon !== null;
  return (
    <li
      className="border-b border-border last:border-b-0"
      data-site={site.code}
    >
      <button
        type="button"
        aria-expanded={open}
        title={fillTemplate(sites.disclose, { code: site.code })}
        className="flex w-full items-center gap-2 rounded-sm py-2 text-start focus-visible:focus-ring pointer-coarse:min-h-control-touch"
        onClick={() => props.onToggle(site)}
      >
        <Icon glyph={open ? chevronDownGlyph : chevronRightGlyph} />
        <span className="font-medium">{site.code}</span>
        <SiteStatePill state={site.state} words={words} />
        <span className="ms-auto flex flex-col items-end text-meta text-text-muted tabular-nums">
          {pluralTemplate(sites.cells, site.cell_count)}
          {placed ? null : <span>{sites.noCoordinates}</span>}
        </span>
      </button>
      {open ? (
        <ul className="ms-6 flex flex-col pb-2">
          {site.cells.map((cell) => (
            <SiteCellLine
              key={cell.id}
              workspaceId={props.workspaceId}
              cell={cell}
              words={words}
              canPreview={props.canPreview}
              onPreview={props.onPreview}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}
// A site in the list (D6 §4): a disclosure button with its code, state and cell count, opening its cells; "No coordinates" when unplaced.
