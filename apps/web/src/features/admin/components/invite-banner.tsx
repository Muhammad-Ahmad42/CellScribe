"use client";

import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { octagonAlertGlyph, triangleAlertGlyph } from "@/components/ui/icons";

import type { SendBanner } from "../lib/invite-flow";
import { causeText } from "../lib/invite-text";
import type { InviteWords } from "../lib/invite-words";
import { InviteFreshCheck } from "./invite-fresh-check";
import type { AppError } from "@/lib/errors";

type InviteBannerProps = {
  id: string;
  words: InviteWords;
  send: SendBanner | null;
  optionsError: AppError | null;
  onRetry: () => void;
};

const shown = (banner: HTMLDivElement | null) =>
  banner?.scrollIntoView({ block: "nearest" });

export function InviteBanner({
  id,
  words,
  send,
  optionsError,
  onRetry,
}: InviteBannerProps) {
  if (optionsError) {
    return (
      <Banner
        ref={shown}
        id={id}
        tone="critical"
        icon={octagonAlertGlyph}
        role="alert"
      >
        <span className="flex flex-wrap items-center justify-between gap-2">
          <span>
            {[words.optionsFailed, causeText(words, optionsError)].join(" ")}
          </span>
          <Button kind="tertiary" size="sm" className="-ms-3" onClick={onRetry}>
            {words.retry}
          </Button>
        </span>
      </Banner>
    );
  }
  if (!send) return null;
  if (send.stop === "fresh") {
    const fresh = { mfaLead: words.mfaLead, mfa: send.message };
    return <InviteFreshCheck words={{ ...fresh, verify: words.verify }} />;
  }
  const icon = send.tone === "warning" ? triangleAlertGlyph : octagonAlertGlyph;
  return (
    <Banner ref={shown} id={id} tone={send.tone} icon={icon} role="alert">
      {send.message}
    </Banner>
  );
}
// O12's banner slot (O12 §4, §8), above the actions: a failed options read with Retry, or a failed send; brought into view as it appears.
