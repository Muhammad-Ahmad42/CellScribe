"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { ReportsWords } from "../lib/reports-words";

type OpenReportLinkProps = {
  workspaceId: string;
  reportId: string;
  words: ReportsWords;
};

export function OpenReportLink({
  workspaceId,
  reportId,
  words,
}: OpenReportLinkProps) {
  const allowed = useCan("reports.read");
  if (!allowed) return null;
  return (
    <Button asChild size="sm">
      <Link href={hrefFor("reports.preview", { workspaceId, reportId })}>
        {words.card.open}
      </Link>
    </Button>
  );
}
// "Open the report" to G2 as a small secondary link (E6 §8), for a run that found no issue, when the person may read reports.
