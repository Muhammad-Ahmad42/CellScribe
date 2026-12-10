"use client";

import Link from "next/link";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { OverviewWords } from "../lib/overview-words";

type OverviewEmptyProps = {
  workspaceId: string;
  address: string | null;
  allowed: boolean;
  words: OverviewWords;
  className?: string;
};

export function OverviewEmpty(props: OverviewEmptyProps) {
  const { workspaceId, address, allowed, words, className } = props;
  const { empty } = words;
  const line =
    allowed && address
      ? fillTemplate(empty.line, { address })
      : empty.lineNoSources;
  return (
    <Card padding="screen" className={className}>
      <div className="flex flex-col items-start gap-2">
        <h2 className="font-semibold">{empty.title}</h2>
        <p className="text-meta text-text-muted">{line}</p>
        {allowed ? (
          <Button asChild size="sm">
            <Link href={hrefFor("settings.dataSources", { workspaceId })}>
              {empty.action}
            </Link>
          </Button>
        ) : (
          <ActionButton allowed={false} reason={empty.noAccess} size="sm">
            {empty.action}
          </ActionButton>
        )}
      </div>
    </Card>
  );
}
// F1's empty state (F1 §8): nothing has arrived, with the address and "Open data sources", disabled with its reason without access.
