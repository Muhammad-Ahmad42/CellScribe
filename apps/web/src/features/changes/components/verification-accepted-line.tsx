"use client";

import { Icon } from "@/components/ui/icon";
import { checkGlyph } from "@/components/ui/icons";
import { displayName } from "@/lib/format";
import { useMe } from "@/lib/session";

import { fill, longDayTime } from "../lib/verification-figures";
import type { Verification } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";

type VerificationAcceptedLineProps = {
  verification: Verification;
  zone: string;
  words: VerificationWords;
};

export function VerificationAcceptedLine({
  verification,
  zone,
  words,
}: VerificationAcceptedLineProps) {
  const me = useMe();
  const { accepted } = verification;
  if (!accepted) {
    return (
      <p className="text-secondary text-text-muted">
        {words.verdict.notAccepted}
      </p>
    );
  }
  const name =
    accepted.by.id === me?.user.id
      ? words.verdict.you
      : displayName(accepted.by.name);
  return (
    <p className="flex items-start gap-2 text-secondary">
      <Icon
        glyph={checkGlyph}
        size="sm"
        className="mt-icon-nudge text-success"
      />
      <span className="tabular-nums">
        {fill(words.verdict.acceptedBy, {
          name,
          ...longDayTime(accepted.at, zone),
        })}
      </span>
    </p>
  );
}
// Who accepted the verdict and when (D10 §8), "you" for the person signed in, or Not accepted yet.
