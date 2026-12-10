"use client";

import Link from "next/link";

import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useAccess } from "@/lib/session";

import type { VisitsWords } from "../lib/visits-words";
import type { Visit } from "../schemas/visits-schema";

type VisitChangeLinkProps = {
  visit: Visit;
  workspaceId: string;
  words: VisitsWords;
};

export function VisitChangeLink({
  visit,
  workspaceId,
  words,
}: VisitChangeLinkProps) {
  const open = useAccess({ capability: "changes.read", flag: "changes" });
  const { change } = visit;
  if (!change) return null;
  const ref = change.ticket_ref ?? change.summary;
  const line = fillTemplate(words.row.change, { ref, summary: change.summary });
  if (!open) return <span className="text-meta text-text-muted">{line}</span>;
  const href = hrefFor("changes.verification", {
    workspaceId,
    changeId: change.id,
  });
  return (
    <Link
      href={href}
      className="truncate text-meta text-text-muted underline focus-visible:focus-ring"
    >
      {line}
    </Link>
  );
}
// A visit's change as a Mist line (K13 §6): a link to D10 when the person may read changes and the release has them, else plain text.
