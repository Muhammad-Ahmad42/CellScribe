"use client";

import { Button } from "@/components/ui/button";
import { rotateCwGlyph } from "@/components/ui/icons";

import type { CompleteWords } from "../lib/setup-checklist-words";

type RunningPartMissingProps = {
  words: CompleteWords;
  retryLabel: string;
  busy: boolean;
  onRetry: () => void;
};

export function RunningPartMissing(props: RunningPartMissingProps) {
  const { words, retryLabel, busy, onRetry } = props;
  return (
    <>
      <span>{words.dash}</span>
      <p className="text-secondary text-text-muted">{words.missing}</p>
      <Button
        size="sm"
        icon={rotateCwGlyph}
        className="mt-auto"
        loading={busy}
        onClick={busy ? undefined : onRetry}
      >
        {retryLabel}
      </Button>
    </>
  );
}
// A part B7 could not read (B7 §8): a dash, why, and Retry, which reads the setup again.
