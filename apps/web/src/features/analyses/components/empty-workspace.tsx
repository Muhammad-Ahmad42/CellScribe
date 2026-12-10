"use client";

import Link from "next/link";

import { EmptyPage } from "@/components/feedback/empty-page";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { inboxGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { AnalysesWords } from "../lib/analyses-words";

export type EmptyWorkspaceProps = {
  workspaceId: string;
  words: AnalysesWords["empty"];
};

function useOffer(workspaceId: string, words: AnalysesWords["empty"]) {
  const canSetUp = useCan("settings.manage");
  const canUpload = useCan("files.upload");
  if (canSetUp) {
    const href = hrefFor("setup.checklist", { workspaceId });
    return { line: words.setup, label: words.setupAction, href };
  }
  if (canUpload) {
    const href = hrefFor("analyses.uploads", { workspaceId });
    return { line: words.upload, label: words.uploadAction, href };
  }
  return { line: words.wait, label: null, href: null };
}

export function EmptyWorkspace({ workspaceId, words }: EmptyWorkspaceProps) {
  const offer = useOffer(workspaceId, words);
  return (
    <div className="flex justify-center pt-8">
      <Card className="w-full max-w-sign-in-card p-8">
        <EmptyPage
          icon={inboxGlyph}
          title={words.title}
          description={offer.line}
        >
          {offer.href && offer.label ? (
            <Button asChild kind="primary" block>
              <Link href={offer.href}>{offer.label}</Link>
            </Button>
          ) : null}
        </EmptyPage>
      </Card>
    </div>
  );
}
// D1's empty workspace (D1 §8): "No data yet" in the full-page form on a card, offering B5, E3 or nothing by the person's capabilities.
