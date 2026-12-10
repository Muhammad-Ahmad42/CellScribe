"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";

import { typesOf } from "../lib/overview-view";
import type { OverviewScope } from "../lib/overview-view";
import type { OverviewWords } from "../lib/overview-words";
import type { EmailSummary } from "../schemas/email-summary-schema";
import { ByTypeSkeleton } from "./by-type-skeleton";
import { OverviewEmpty } from "./overview-empty";
import { TypeList } from "./type-list";
import { TypeTable } from "./type-table";

type EmailsByTypeCardProps = {
  scope: OverviewScope;
  words: OverviewWords;
  summary: EmailSummary | null;
  failed: boolean;
  address: string | null;
  canSources: boolean;
};

const FRAME = "flex min-w-0 grow-2 basis-split-main flex-col overflow-hidden";

export function EmailsByTypeCard(props: EmailsByTypeCardProps) {
  const { scope, words, summary, failed, address, canSources } = props;
  const titleId = useId();
  if (failed) return null;
  if (!summary) return <ByTypeSkeleton className={FRAME} />;
  const { workspaceId } = scope;
  if (!summary.has_any_email) {
    const empty = { workspaceId, address, words, allowed: canSources };
    return <OverviewEmpty {...empty} className={FRAME} />;
  }
  const rows = typesOf(summary, words, scope);
  return (
    <Card asChild padding="none" className={FRAME}>
      <section aria-labelledby={titleId}>
        <div className="flex items-center justify-between gap-2 ps-card-inline pe-4 pt-card-head-start pb-3">
          <h2 id={titleId} className="text-card-heading">
            {words.types.title}
          </h2>
        </div>
        <TypeTable rows={rows} words={words} />
        <TypeList rows={rows} />
      </section>
    </Card>
  );
}
// F1's Today by type (F1 §4): the table, the phone cards, a skeleton or the empty state.
