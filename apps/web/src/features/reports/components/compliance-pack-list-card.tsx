"use client";

import Link from "next/link";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { displayName } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import { periodText } from "../lib/compliance-view";
import type { ComplianceWords } from "../lib/compliance-words";
import type { PackList } from "../store/compliance-packs-store";
import { ComplianceStatePill } from "./compliance-state-pill";

type CompliancePackListCardProps = {
  workspaceId: string;
  list: PackList;
  selected: string | null;
  words: ComplianceWords;
  onMore: () => void;
};

const ROW =
  "flex items-start gap-3 rounded-md px-2 py-2 no-underline hover:bg-surface-2 focus-visible:focus-ring aria-[current=page]:bg-tint";

export function CompliancePackListCard(props: CompliancePackListCardProps) {
  const { workspaceId, list, selected, words, onMore } = props;
  const headingId = useId();
  return (
    <Card
      asChild
      padding="side"
      className="flex min-w-0 grow basis-split-side flex-col gap-card-tight wide:max-w-list-side-wide"
    >
      <nav aria-labelledby={headingId}>
        <h2 id={headingId} className="text-card-heading">
          {words.list.title}
        </h2>
        <ul className="flex flex-col gap-1">
          {list.rows.map((row) => (
            <li key={row.id}>
              <Link
                replace
                scroll={false}
                href={hrefFor(
                  "reports.compliancePacks",
                  { workspaceId },
                  { pack: row.id },
                )}
                aria-current={row.id === selected ? "page" : undefined}
                className={ROW}
              >
                <span className="flex min-w-0 grow flex-col gap-stack-tight">
                  <span className="font-medium">{displayName(row.label)}</span>
                  <span className="text-meta text-text-muted">
                    {periodText(row.period, words)}
                  </span>
                </span>
                <ComplianceStatePill
                  state={row.state}
                  words={words}
                  size="sm"
                />
              </Link>
            </li>
          ))}
        </ul>
        {list.nextCursor ? (
          <Button
            kind="tertiary"
            size="sm"
            className="self-start"
            loading={list.more === "loading"}
            onClick={onMore}
          >
            {words.list.more}
          </Button>
        ) : null}
      </nav>
    </Card>
  );
}
// G3's Packs card (G3 §4): a nav of links, each pack's label, period and state, the open one current, and "Show more packs".
