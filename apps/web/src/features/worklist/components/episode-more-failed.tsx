"use client";

import { causeLine } from "@/components/feedback/access-words";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { triangleAlertGlyph } from "@/components/ui/icons";
import type { AppError } from "@/lib/errors";

import type { EpisodeWords } from "../lib/episode-words";

type EpisodeMoreFailedProps = {
  error: AppError;
  words: EpisodeWords;
  onRetry: () => void;
};

export function EpisodeMoreFailed({
  error,
  words,
  onRetry,
}: EpisodeMoreFailedProps) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border py-2 ps-card-inline pe-3 text-secondary"
    >
      <Icon glyph={triangleAlertGlyph} size="sm" className="text-critical" />
      <span className="font-medium">{words.own.moreFailed}</span>
      <span className="text-text-muted">{causeLine(error, words.states)}</span>
      <Button kind="tertiary" size="sm" onClick={onRetry}>
        {words.states.retry}
      </Button>
    </div>
  );
}
// D3's failed "Show more" (D3 §7): an inline row under the cells already shown, with the cause line and its own Retry.
