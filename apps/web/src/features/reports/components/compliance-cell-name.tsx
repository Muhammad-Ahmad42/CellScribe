"use client";

import Link from "next/link";

import { TextLink } from "@/components/ui/text-link";
import { displayName } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useAccess } from "@/lib/session";

import type { PackCell } from "../schemas/compliance-pack-schema";

type ComplianceCellNameProps = { workspaceId: string; cell: PackCell["cell"] };

export function ComplianceCellName({
  workspaceId,
  cell,
}: ComplianceCellNameProps) {
  const linked = useAccess({ capability: "cells.read", flag: "web_workspace" });
  if (!linked) return <>{displayName(cell.name)}</>;
  const href = hrefFor(
    "network.cell",
    { workspaceId, cellId: String(cell.id) },
    { from: "pack" },
  );
  return (
    <TextLink asChild>
      <Link href={href}>{displayName(cell.name)}</Link>
    </TextLink>
  );
}
// A cell's name in G3's table (G3 §4): a link to D5 with ?from=pack when web_workspace is on, else plain text.
