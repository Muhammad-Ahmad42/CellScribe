"use client";

import Link from "next/link";

import { EmptyPage } from "@/components/feedback/empty-page";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { listChecksGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";

import type { CompleteWords } from "../lib/setup-checklist-words";

type SetupNotFinishedProps = { workspaceId: string; words: CompleteWords };

export function SetupNotFinished({
  workspaceId,
  words,
}: SetupNotFinishedProps) {
  return (
    <div className="flex w-full justify-center pt-8">
      <Card className="w-full max-w-sign-in-card p-8">
        <EmptyPage
          icon={listChecksGlyph}
          headingLevel="h1"
          title={words.notFinishedTitle}
          description={words.notFinished}
        >
          <Button asChild kind="primary" block>
            <Link href={hrefFor("setup.checklist", { workspaceId })}>
              {words.openChecklist}
            </Link>
          </Button>
        </EmptyPage>
      </Card>
    </div>
  );
}
// B7 before the required steps are done (B7 §8): the full-page form that opens the checklist.
