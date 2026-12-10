"use client";

import { useId } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { Card } from "@/components/ui/card";
import { RuleRow } from "@/components/ui/rule-row";
import { formatCount } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan, useWorkspace } from "@/lib/session";

import type { OperationsWords } from "../lib/operations-words";
import type { Operations } from "../schemas/operations-schema";
import { OperationsLateRow } from "./operations-late-row";
import { OperationsPart } from "./operations-part";
import { OperationsSideLink } from "./operations-side-link";

type ReportsCardProps = {
  workspaceId: string;
  view: Operations;
  words: OperationsWords;
  access: PartErrorWords;
  onRetry: () => void;
};

export function OperationsReportsCard(props: ReportsCardProps) {
  const { workspaceId, view, words, access, onRetry } = props;
  const titleId = useId();
  const canOpen = useCan("reports.read", { workspaceId });
  const zone = useWorkspace(workspaceId)?.time_zone ?? "UTC";
  const reports = view.reports.value;
  return (
    <OperationsPart
      part={view.reports}
      title={words.loadFailed}
      {...{ access, onRetry }}
    >
      <Card asChild padding="screen" className="flex flex-col gap-card-tight">
        <section aria-labelledby={titleId}>
          <h2 id={titleId} className="text-card-heading">
            {words.reports.title}
          </h2>
          <dl>
            <RuleRow
              described
              item={words.reports.onTime}
              approver={formatCount(reports?.on_time ?? 0)}
            />
            <RuleRow
              described
              item={
                reports ? (
                  <OperationsLateRow {...{ reports, zone, words }} />
                ) : null
              }
              approver={formatCount(reports?.late ?? 0)}
            />
            <RuleRow
              described
              item={words.reports.notDelivered}
              approver={formatCount(reports?.not_delivered ?? 0)}
            />
          </dl>
          {canOpen ? (
            <OperationsSideLink href={hrefFor("reports.list", { workspaceId })}>
              {words.reports.open}
            </OperationsSideLink>
          ) : null}
        </section>
      </Card>
    </OperationsPart>
  );
}
// H3's Reports card (H3 §4): delivered on time, late and not delivered, the late row explained in a tooltip, and a link to G1.
