"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { messageSquareGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";
import { useAccess } from "@/lib/session";

import type { IssueWords } from "../lib/issue-words";
import type { Issue } from "../lib/worklist-types";

type IssueHeaderProps = {
  workspaceId: string;
  issue: Issue;
  words: IssueWords;
};

export function HeaderActions({
  workspaceId,
  issue,
  words,
}: Omit<IssueHeaderProps, "zone">) {
  const ask = useAccess({ capability: "questions.ask", flag: "ask" });
  const cell = useAccess({ capability: "cells.read", flag: "web_workspace" });
  if (!ask && !cell) return null;
  return (
    <>
      {ask ? (
        <Button asChild>
          <Link
            href={hrefFor(
              "ask.questions",
              { workspaceId },
              { issue: issue.id },
            )}
          >
            <Icon glyph={messageSquareGlyph} />
            {words.own.ask}
          </Link>
        </Button>
      ) : null}
      {cell ? (
        <Button asChild kind="tertiary">
          <Link
            href={hrefFor(
              "network.cell",
              { workspaceId, cellId: String(issue.cell.id) },
              { kpi: issue.kpi.code },
            )}
          >
            {words.own.openCell}
          </Link>
        </Button>
      ) : null}
    </>
  );
}
// D4's header actions (V1): Ask about this issue under ask, Open cell page under web_workspace, each needing its capability.
