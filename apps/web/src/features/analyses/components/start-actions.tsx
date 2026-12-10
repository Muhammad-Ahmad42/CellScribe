"use client";

import { ActionButton } from "@/components/ui/action-button";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { circleXGlyph } from "@/components/ui/icons";

import type { StartWords } from "../lib/start-words";

type StartActionsProps = {
  uploads: boolean;
  uploadReason: string | null;
  busy: boolean;
  banner: string | null;
  words: StartWords;
  onCancel: () => void;
};

export function StartActions({
  uploads,
  uploadReason,
  busy,
  banner,
  words,
  onCancel,
}: StartActionsProps) {
  return (
    <>
      {banner ? (
        <Banner tone="critical" icon={circleXGlyph} role="alert">
          {banner}
        </Banner>
      ) : null}
      <div className="flex flex-wrap justify-end gap-2 max-tablet:flex-col-reverse max-tablet:items-stretch">
        <Button kind="tertiary" onClick={onCancel}>
          {words.cancel}
        </Button>
        <ActionButton
          type="submit"
          kind="primary"
          allowed={!uploads || uploadReason === null}
          reason={uploadReason ?? undefined}
          loading={busy && !uploads}
        >
          {uploads ? words.continue : words.run}
        </ActionButton>
      </div>
    </>
  );
}
// E2's actions (E2 §4, §8): the start's critical banner above them, Cancel, then the one primary by the data choice.
