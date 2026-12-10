"use client";

import type { ReactNode } from "react";

import { Banner } from "@/components/ui/banner";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { octagonAlertGlyph } from "@/components/ui/icons";
import { displayName } from "@/lib/format";

import { fill } from "../lib/verification-figures";
import type { ChangeDetail, Verification } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";
import { VerificationAcceptedLine } from "./verification-accepted-line";
import { VerificationVerdictLines } from "./verification-verdict-lines";
import { VerificationVerdictPill } from "./verification-verdict-pill";

type VerificationVerdictCardProps = {
  change: ChangeDetail;
  verification: Verification | null;
  zone: string;
  words: VerificationWords;
  status: ReactNode;
  actions: ReactNode;
};

function failedBanner(change: ChangeDetail, words: VerificationWords) {
  const { verdict } = words;
  const line = change.rollback
    ? fill(verdict.failedRollback, { rollback: displayName(change.rollback) })
    : verdict.failedNoRollback;
  return (
    <Banner tone="critical" compact icon={octagonAlertGlyph}>
      <p>
        <strong className="font-semibold">{verdict.failedLead}</strong> {line}
      </p>
    </Banner>
  );
}

export function VerificationVerdictCard(props: VerificationVerdictCardProps) {
  const { change, verification, zone, words } = props;
  const waiting = Boolean(
    verification?.latest && !verification.accepted && !change.running,
  );
  const decided = verification && !change.running;
  const state = decided ? verification.verdict : change.verdict_state;
  const hint =
    verification?.verdict === "not_enough_data"
      ? words.verdict.hintNotEnough
      : words.verdict.hint;
  return (
    <Card
      asChild
      padding="screen"
      tone={waiting ? "tint" : "default"}
      edge={waiting ? "primary" : "none"}
      className="flex flex-col gap-card-loose"
    >
      <section aria-label={words.verdict.title}>
        <CardHead title={words.verdict.title}>
          <VerificationVerdictPill state={state} words={words} />
        </CardHead>
        {props.status}
        {verification && !change.running ? (
          <>
            <VerificationVerdictLines {...{ verification, zone, words }} />
            <VerificationAcceptedLine {...{ verification, zone, words }} />
            {verification.verdict === "fail"
              ? failedBanner(change, words)
              : null}
            {props.actions}
            {verification.latest ? (
              <p className="text-meta text-text-muted">{hint}</p>
            ) : null}
          </>
        ) : null}
      </section>
    </Card>
  );
}
// D10's Verdict card (D10 §4, §8): tinted with the accent edge while it waits, its pill, lines, acceptance, failed banner and actions.
