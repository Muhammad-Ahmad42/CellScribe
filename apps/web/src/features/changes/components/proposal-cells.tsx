"use client";

import Link from "next/link";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { TextButton } from "@/components/ui/text-button";
import { displayName, fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan, useFlag } from "@/lib/session";

import type { ProposalWords } from "../lib/change-proposal-words";
import type { ChangeProposal } from "../schemas/change-proposal-schema";

const SHOWN = 3;

type Cell = ChangeProposal["cells"][number];

type ProposalCellsProps = {
  workspaceId: string;
  cells: readonly Cell[];
  words: ProposalWords;
};

export function ProposalCells(props: ProposalCellsProps) {
  const { workspaceId, cells, words } = props;
  const flag = useFlag("web_workspace", { workspaceId });
  const can = useCan("cells.read", { workspaceId });
  const line = (cell: Cell) =>
    fillTemplate(words.change.cell, {
      name: displayName(cell.name),
      site: displayName(cell.site_name),
    });
  const rest = cells.slice(SHOWN);
  return (
    <ul className="flex flex-col items-start gap-stack-tight">
      {cells.slice(0, SHOWN).map((cell) => (
        <li key={cell.id}>
          {flag && can ? (
            <Link
              className="rounded-sm text-primary-text focus-visible:focus-ring"
              href={hrefFor("network.cell", {
                workspaceId,
                cellId: String(cell.id),
              })}
            >
              {line(cell)}
            </Link>
          ) : (
            line(cell)
          )}
        </li>
      ))}
      {rest.length ? (
        <li>
          <DeferredTooltip content={rest.map(line).join(", ")}>
            <TextButton tone="muted">
              {fillTemplate(words.change.more, { count: rest.length })}
            </TextButton>
          </DeferredTooltip>
        </li>
      ) : null}
    </ul>
  );
}
// D14's cells (D14 §6, §7): name and site, a link to D5 only with its flag and capability, and past three a count with the rest.
