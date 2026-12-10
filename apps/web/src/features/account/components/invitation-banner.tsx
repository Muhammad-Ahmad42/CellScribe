import { fillWords } from "@/components/feedback/access-words";
import { Banner } from "@/components/ui/banner";
import { circleAlertGlyph, triangleAlertGlyph } from "@/components/ui/icons";

import type { InvitationWords } from "../lib/invitation-words";
import type { InvitationBanner as Failure } from "../store/invitation-store";

type InvitationBannerProps = {
  words: InvitationWords;
  mismatch: { invited: string; current: string } | null;
  failure: Failure;
  signOutFailed: boolean;
};

export function InvitationBanner({
  words,
  mismatch,
  failure,
  signOutFailed,
}: InvitationBannerProps) {
  if (signOutFailed) {
    return (
      <Banner tone="critical" icon={circleAlertGlyph} role="alert">
        {words.signOutFailed}
      </Banner>
    );
  }
  if (mismatch) {
    return (
      <Banner tone="warning" icon={triangleAlertGlyph} role="status">
        {fillWords(words.mismatch, mismatch)}
      </Banner>
    );
  }
  if (!failure) return null;
  const text =
    failure === "create_failed" ? words.createFailed : words.joinFailed;
  return (
    <Banner tone="critical" icon={circleAlertGlyph} role="alert">
      {text}
    </Banner>
  );
}
// A2's banner slot (A2 §4, §8): the polite other-address warning, or the critical line when creating or joining fails.
