"use client";

import Link from "next/link";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { TOUCH_AREA } from "@/components/ui/touch-target";
import { hrefFor } from "@/lib/navigation";
import { mergeClasses } from "@/lib/styling/variants";

import type { EpisodeCell } from "../lib/episode-types";
import type { WithheldAction } from "../lib/worklist-types";

type EpisodeCellNameProps = {
  workspaceId: string;
  cell: EpisodeCell["cell"];
  withheld: WithheldAction | null;
};

export function EpisodeCellName({
  workspaceId,
  cell,
  withheld,
}: EpisodeCellNameProps) {
  if (withheld) {
    return (
      <DeferredTooltip content={withheld.reason}>
        <span
          tabIndex={0}
          className="rounded-sm font-semibold focus-visible:focus-ring"
        >
          {cell.name}
          <span className="sr-only"> {withheld.reason}</span>
        </span>
      </DeferredTooltip>
    );
  }
  const href = hrefFor("network.cell", {
    workspaceId,
    cellId: String(cell.id),
  });
  return (
    <Link
      href={href}
      className={mergeClasses(
        TOUCH_AREA,
        "rounded-sm font-semibold text-primary-text underline focus-visible:focus-ring",
      )}
    >
      {cell.name}
    </Link>
  );
}
// A D3 cell's name (D3 §7): a link to its cell page (D5), or plain text with the reason from required_roles when the role cannot open it.
