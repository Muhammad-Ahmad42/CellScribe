import { Banner } from "@/components/ui/banner";
import { octagonAlertGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import type { FormBanner } from "../lib/recipient-list-failure";
import type { RecipientListWords } from "../lib/recipient-list-words";

type RecipientListFormBannerProps = {
  banner: FormBanner | null;
  seconds: number;
  words: RecipientListWords["banners"];
};

export function RecipientListFormBanner({
  banner,
  seconds,
  words,
}: RecipientListFormBannerProps) {
  if (!banner) return null;
  if (banner === "changed" || banner === "waiting") {
    const lead = banner === "changed" ? words.changedLead : words.waitingLead;
    const line = banner === "changed" ? words.changedLine : words.waitingLine;
    return (
      <Banner tone="warning" icon={triangleAlertGlyph} role="alert">
        <strong className="font-semibold">{lead}</strong> {line}
      </Banner>
    );
  }
  const text =
    banner === "rateLimited"
      ? fillTemplate(words.rateLimited, { seconds })
      : words[banner];
  return (
    <Banner tone="critical" icon={octagonAlertGlyph} role="alert">
      {text}
    </Banner>
  );
}
// The form's banner (J11 §8): the list changed or a change already waits, in warning; a failed or timed-out send, in critical.
