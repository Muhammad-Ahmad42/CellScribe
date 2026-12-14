"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";
import { useFlag } from "@/lib/session";

import type { IssuePage } from "../lib/worklist-types";
import type { TopIssuesWords } from "../lib/worklist-words";

export function HeadLink({
  workspaceId,
  page,
  words,
}: {
  workspaceId: string;
  page: IssuePage;
  words: TopIssuesWords;
}) {
  const v1 = useFlag("web_workspace");
  if (page.day === null || page.run_id === null) return null;
  const href = v1
    ? hrefFor("worklist.issues", { workspaceId }, { day: page.day })
    : hrefFor("analyses.results", { workspaceId, runId: page.run_id });
  return (
    <Button asChild kind="tertiary" size="sm">
      <Link href={href}>
        {v1 ? words.own.openWorklist : words.own.openResults}
        <Icon glyph={chevronRightGlyph} />
      </Link>
    </Button>
  );
}
// The Top issues head link (D1 §7; P1): Open worklist for the day from V1, else Open results for the run; none before any run.
