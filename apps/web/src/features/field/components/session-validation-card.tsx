"use client";

import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { hrefFor } from "@/lib/navigation";

import type { SessionWords } from "../lib/session-words";
import type { SessionValidation } from "../schemas/field-session-schema";
import { SessionGatedLink } from "./session-gated-link";
import { SessionValidationLines } from "./session-validation-lines";
import { SessionValidationNotes } from "./session-validation-notes";
import { SessionValidationTable } from "./session-validation-table";
import { SessionVerdictPill } from "./session-verdict-pill";

type SessionValidationCardProps = {
  workspaceId: string;
  validation: SessionValidation;
  zone: string;
  words: SessionWords;
};

export function SessionValidationCard(props: SessionValidationCardProps) {
  const { workspaceId, validation, zone, words } = props;
  const copy = words.validation;
  const changeId = validation.change.id;
  return (
    <Card asChild padding="side" className="flex flex-col gap-card-loose">
      <section aria-labelledby="session-validation-title">
        <CardHead
          title={<span id="session-validation-title">{copy.title}</span>}
        >
          <SessionVerdictPill
            state={validation.verdict_state}
            words={copy.pills}
          />
        </CardHead>
        <SessionValidationLines {...{ workspaceId, validation, zone, words }} />
        <SessionValidationNotes {...{ validation, zone }} words={copy} />
        {validation.points.length > 0 ? (
          <SessionValidationTable rows={validation.points} words={words} />
        ) : null}
        <SessionGatedLink
          workspaceId={workspaceId}
          capability="changes.read"
          flag="changes"
          kind="tertiary"
          size="sm"
          className="-ms-3 self-start"
          href={hrefFor("changes.verification", { workspaceId, changeId })}
          denied={words.actions.noChange}
        >
          {words.actions.openChange}
        </SessionGatedLink>
      </section>
    </Card>
  );
}
// K14's change validation card (K14 §4, §8): the verdict pill, its lines and notes, the points before and after, and "Open the change".
