"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { statusWaitingGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { displayName } from "@/lib/format";

import type { EnergySend } from "../hooks/use-energy-send";
import { windowText } from "../lib/energy-text";
import { EnergyCandidateReview } from "./energy-candidate-review";
import type { EnergyListProps } from "./energy-candidate-table";
import { EnergyGuardrailList } from "./energy-guardrail-list";

type EnergyCandidateCardsProps = EnergyListProps & {
  workspaceId: string;
  send: EnergySend;
};

export function EnergyCandidateCards(props: EnergyCandidateCardsProps) {
  const { rows, selected, zone, words, onChoose, workspaceId, send } = props;
  return (
    <ul
      aria-label={words.caption}
      className="flex flex-col gap-2 p-4 tablet:hidden"
    >
      {rows.map((row) => (
        <li key={row.id} className="flex flex-col gap-2">
          <Card nested className="flex flex-col items-start gap-2">
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">
                {displayName(row.cell_name)}
              </span>
              <Pill tone="neutral">{words.kinds[row.kind]}</Pill>
              {row.proposal_id ? (
                <Pill tone="outline" icon={statusWaitingGlyph}>
                  {words.row.waiting}
                </Pill>
              ) : null}
            </span>
            <span className="text-meta text-text-muted tabular-nums">
              {windowText(row.window, zone, words)}
            </span>
            <EnergyGuardrailList guardrails={row.guardrails} words={words} />
            <Button
              size="sm"
              aria-expanded={row.id === selected}
              onClick={() => onChoose(row.id)}
            >
              {words.row.review}
            </Button>
          </Card>
          {row.id === selected ? (
            <EnergyCandidateReview
              {...{ workspaceId, zone, words, send }}
              candidate={row}
            />
          ) : null}
        </li>
      ))}
    </ul>
  );
}
// D13's candidates as cards on a phone (D13 §10), the review opening below the chosen one; the table hides at the same width.
