"use client";

import Link from "next/link";

import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

type ReportCellNameProps = {
  workspaceId: string;
  issueId: string | null;
  name: string;
  sub: string | null;
};

export function ReportCellName({
  workspaceId,
  issueId,
  name,
  sub,
}: ReportCellNameProps) {
  const allowed = useCan("issues.read");
  const label =
    issueId && allowed ? (
      <Link
        href={hrefFor("worklist.issue", { workspaceId, issueId })}
        className="rounded-sm font-medium text-text hover:text-primary-text focus-visible:focus-ring"
      >
        {name}
      </Link>
    ) : (
      <span className="font-medium">{name}</span>
    );
  return (
    <span className="inline-flex flex-col">
      {label}
      {sub ? <span className="text-meta text-text-muted">{sub}</span> : null}
    </span>
  );
}
// A cell's name in a sheet (G2 §4.2): a link to D4 with a row issue and issues.read, plain text otherwise.
