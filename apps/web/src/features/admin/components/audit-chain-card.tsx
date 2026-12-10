"use client";

import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import type { ZoneClock } from "@/lib/format";

import type { AuditChainView } from "../hooks/use-audit-chain";
import type { AuditWords } from "../lib/audit-words";
import { AuditChainBody } from "./audit-chain-body";
import { AuditChainPill } from "./audit-chain-pill";
import { AuditChainRowsSkeleton } from "./audit-chain-rows-skeleton";

type AuditChainCardProps = {
  chain: AuditChainView;
  words: AuditWords;
  access: AccessWords;
  clock: ZoneClock;
  meId: string | null;
};

export function AuditChainCard(props: AuditChainCardProps) {
  const { chain: view, words, access } = props;
  const headingId = useId();
  const { chain, read } = view;
  const failed = read.resource.status === "error";
  return (
    <Card
      asChild
      className="flex flex-col gap-card-tight px-card-inline py-card-block"
    >
      <section
        aria-labelledby={headingId}
        aria-busy={chain || failed ? undefined : true}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id={headingId} className="text-card-heading">
            {words.chain.title}
          </h2>
          {chain ? (
            <AuditChainPill
              chain={chain}
              running={view.running}
              words={words}
            />
          ) : null}
        </div>
        {failed ? (
          <PartError
            nested
            title={words.chain.errorTitle}
            error={read.resource.error}
            access={access}
            onRetry={read.retry}
          />
        ) : chain ? (
          <AuditChainBody {...props} data={chain} />
        ) : (
          <AuditChainRowsSkeleton />
        )}
      </section>
    </Card>
  );
}
// J14's chain card (J14 §4, §8): its title and pill, then its body, its own error with Retry, or four rows in skeleton.
