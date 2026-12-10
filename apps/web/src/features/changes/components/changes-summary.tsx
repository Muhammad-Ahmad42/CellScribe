"use client";

import Link from "next/link";

import { Tooltip } from "@/components/overlays/tooltip";
import { TextLink } from "@/components/ui/text-link";
import { displayName } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { ChangesWords } from "../lib/changes-words";
import type { ChangeRow } from "../schemas/changes-schema";
import { ChangesOriginLine } from "./changes-origin-line";

type ChangesSummaryProps = {
  workspaceId: string;
  row: ChangeRow;
  words: ChangesWords;
};

export function ChangesSummary({
  workspaceId,
  row,
  words,
}: ChangesSummaryProps) {
  const summary = displayName(row.summary);
  const href = hrefFor("changes.verification", {
    workspaceId,
    changeId: row.id,
  });
  return (
    <span className="flex min-w-0 flex-col gap-stack-tight">
      <Tooltip content={summary} describes={false}>
        <TextLink asChild className="block min-h-target-pointer font-semibold">
          <Link href={href} data-change-link={row.id}>
            <span className="line-clamp-2">{summary}</span>
          </Link>
        </TextLink>
      </Tooltip>
      <ChangesOriginLine workspaceId={workspaceId} row={row} words={words} />
    </span>
  );
}
// A change's summary (D9 §4, §12): the link to D10, two lines at most with its tooltip, and the origin line under it.
