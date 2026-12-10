"use client";

import Link from "next/link";
import { useId } from "react";

import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";
import { TextLink } from "@/components/ui/text-link";
import { displayName } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useFlag } from "@/lib/session";
import { mergeClasses } from "@/lib/styling/variants";

import type { EnergySend } from "../hooks/use-energy-send";
import { windowText } from "../lib/energy-text";
import type { EnergyWords } from "../lib/energy-words";
import type { EnergyCandidate } from "../schemas/energy-schema";
import { EnergyGuardrailTable } from "./energy-guardrail-table";
import { EnergySendAction } from "./energy-send-action";

export type EnergyCandidateReviewProps = {
  workspaceId: string;
  candidate: EnergyCandidate;
  zone: string;
  words: EnergyWords;
  send: EnergySend;
  className?: string;
};

export function EnergyCandidateReview(props: EnergyCandidateReviewProps) {
  const { workspaceId, candidate, zone, words, send } = props;
  const titleId = useId();
  const cellPage = useFlag("web_workspace");
  const cellId = String(candidate.cell_id);
  return (
    <Card
      asChild
      padding="screen"
      className={mergeClasses("flex flex-col gap-3", props.className)}
    >
      <aside aria-labelledby={titleId}>
        <h2 id={titleId} className="text-card-heading">
          {displayName(candidate.cell_name)}
        </h2>
        <p className="text-meta text-text-muted tabular-nums">
          {windowText(candidate.window, zone, words)}
        </p>
        <Pill tone="neutral" className="self-start">
          {words.kinds[candidate.kind]}
        </Pill>
        {cellPage ? (
          <TextLink asChild className="self-start text-meta">
            <Link href={hrefFor("network.cell", { workspaceId, cellId })}>
              {words.review.cellPage}
            </Link>
          </TextLink>
        ) : null}
        <EnergyGuardrailTable guardrails={candidate.guardrails} words={words} />
        <EnergySendAction {...{ candidate, send, words }} />
        <p className="text-meta text-text-muted">{words.review.note}</p>
      </aside>
    </Card>
  );
}
// D13's review card (D13 §4): the cell, window and kind, the KPIs that must hold, the action, and that nothing changes yet.
