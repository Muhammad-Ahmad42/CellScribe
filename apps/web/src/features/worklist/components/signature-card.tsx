import { useId } from "react";

import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { circleCheckGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { hrefFor } from "@/lib/navigation";

import { dayText, fillWords, joinDot } from "../lib/format-figures";
import type { IssueWords } from "../lib/issue-words";
import type { FaultSignature } from "../lib/worklist-types";
import { GatedLink } from "./gated-link";
import { SignatureConditions } from "./signature-conditions";

type SignatureCardProps = {
  workspaceId: string;
  signature: FaultSignature;
  day: string;
  words: IssueWords;
};

export function SignatureCard({
  workspaceId,
  signature,
  day,
  words,
}: SignatureCardProps) {
  const { own } = words;
  const titleId = useId();
  const met = signature.conditions.filter((condition) => condition.met).length;
  return (
    <Card asChild padding="screen" className="flex flex-col gap-3">
      <section aria-labelledby={titleId}>
        <CardHead title={<span id={titleId}>{own.signature}</span>}>
          <GatedLink
            workspaceId={workspaceId}
            capability="fault_signatures.read"
            href={hrefFor("worklist.faultSignatures", { workspaceId })}
            words={words.shared}
            kind="tertiary"
            size="sm"
            className="-me-2"
          >
            {own.allSignatures}
          </GatedLink>
        </CardHead>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <span className="flex flex-col">
            <span className="font-semibold">
              {joinDot(signature.family, signature.name)}
            </span>
            <span className="text-secondary text-text-muted tabular-nums">
              {fillWords(own.fired, {
                cells: signature.fired_cells_today,
                times: signature.fired_90d,
              })}
            </span>
          </span>
          <Pill tone="neutral" icon={circleCheckGlyph}>
            {fillWords(own.conditionsMet, {
              met,
              total: signature.conditions.length,
            })}
          </Pill>
        </div>
        <SignatureConditions
          conditions={signature.conditions}
          dayLabel={dayText(day)}
          labelledBy={titleId}
          words={words}
        />
      </section>
    </Card>
  );
}
// D4's Fault signature that fired (D4 §4.1): the signature, how often it fires, how many conditions it met, and each condition.
