"use client";

import Link from "next/link";
import { useId } from "react";

import { PartError } from "@/components/feedback/part-error";
import type { AccessWords } from "@/components/feedback/access-words";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import type { ReadView } from "@/lib/reads";
import { hrefFor } from "@/lib/navigation";

import type { RunWords } from "../lib/run-words";
import { timedLine } from "../lib/timed-line";
import type { AuditEntryPage } from "../schemas/run-audit-schema";
import { TimedText } from "./timed-text";

type RunAuditCardProps = {
  view: ReadView<AuditEntryPage>;
  words: RunWords;
  access: AccessWords;
  zone: string;
  workspaceId: string;
  runId: string;
};

export function RunAuditCard(props: RunAuditCardProps) {
  const { view, words, access, zone, workspaceId, runId } = props;
  const headingId = useId();
  const { data, error, status } = view.resource;
  const timed = { zone, name: words.header.timeName };
  const href = hrefFor(
    "settings.auditLog",
    { workspaceId },
    { actor: `agent:${runId}` },
  );
  return (
    <Card asChild padding="side" className="flex flex-col gap-card-tight">
      <section aria-labelledby={headingId} aria-busy={status === "loading"}>
        <div className="flex flex-col">
          <h2 id={headingId} className="text-card-heading">
            {words.audit.title}
          </h2>
          <span className="text-meta text-text-muted">{words.audit.line}</span>
        </div>
        {data ? (
          <ul className="m-0 flex list-none flex-col gap-stack-tight p-0 text-secondary">
            {data.data.length ? (
              data.data.map((entry) => (
                <li key={entry.id} className="flex gap-3">
                  <span className="shrink-0 text-text-muted tabular-nums">
                    <TimedText
                      line={timedLine("{time}", entry.at)}
                      {...timed}
                    />
                  </span>
                  <span className="wrap-anywhere">{entry.label}</span>
                </li>
              ))
            ) : (
              <li className="text-text-muted">{words.audit.empty}</li>
            )}
          </ul>
        ) : status === "error" ? (
          <PartError
            title={words.audit.error}
            error={error}
            access={access}
            onRetry={view.retry}
          />
        ) : (
          <Skeleton className="h-icon-lg w-full" />
        )}
        <Button asChild kind="tertiary" size="sm" className="-ms-3 self-start">
          <Link href={href}>
            {words.audit.open}
            <Icon glyph={chevronRightGlyph} />
          </Link>
        </Button>
      </section>
    </Card>
  );
}
// F3's audit card (F3 §4.1): up to five of the run's audit entries, newest first, and the link to the audit log filtered to the run.
