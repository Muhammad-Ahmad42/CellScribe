"use client";

import Link from "next/link";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { TOUCH_AREA } from "@/components/ui/touch-target";
import { displayName } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan, useFlag, useWorkspace } from "@/lib/session";
import { mergeClasses } from "@/lib/styling/variants";

import { fill } from "../lib/verification-figures";
import type { ChangeCell } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";

type VerificationCellNameProps = {
  workspaceId: string;
  cell: ChangeCell;
  words: VerificationWords;
};

export function VerificationCellName(props: VerificationCellNameProps) {
  const { workspaceId, cell, words } = props;
  const scope = { workspaceId };
  const flagged = useFlag("web_workspace", scope);
  const allowed = useCan("cells.read", scope);
  const workspace = useWorkspace(workspaceId)?.name ?? "";
  const name = displayName(cell.name);
  if (!flagged) return <span>{name}</span>;
  if (!allowed) {
    const reason = fill(words.noAccess, { workspace });
    return (
      <DeferredTooltip content={reason}>
        <span tabIndex={0} className="rounded-sm focus-visible:focus-ring">
          {name}
          <span className="sr-only"> {reason}</span>
        </span>
      </DeferredTooltip>
    );
  }
  const params = { workspaceId, cellId: String(cell.id) };
  return (
    <Link
      href={hrefFor("network.cell", params, { tab: "changes" })}
      className={mergeClasses(
        TOUCH_AREA,
        "rounded-sm text-primary-text underline focus-visible:focus-ring",
      )}
    >
      {name}
    </Link>
  );
}
// A cell named on D10 (D10 §7): a link to D5's What changed tab, plain text with web_workspace off, its reason without cells.read.
