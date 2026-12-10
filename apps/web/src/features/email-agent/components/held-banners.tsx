import { Banner } from "@/components/ui/banner";
import { shieldAlertGlyph, triangleAlertGlyph } from "@/components/ui/icons";

import type { QuarantineWords } from "../lib/quarantine-words";
import type { QuarantinedEmail } from "../schemas/quarantine-schema";

type HeldBannersProps = { email: QuarantinedEmail; words: QuarantineWords };

export function HeldBanners({ email, words }: HeldBannersProps) {
  const { banners } = words;
  const unauthenticated = email.checks.authentication.result === "failed";
  const infected = email.attachments.some(
    ({ verdict }) => verdict === "infected",
  );
  return (
    <>
      {infected ? (
        <Banner tone="critical" compact icon={shieldAlertGlyph}>
          <strong className="font-semibold">{banners.infectedLead}</strong>{" "}
          {banners.infected}
        </Banner>
      ) : null}
      {unauthenticated ? (
        <Banner tone="warning" compact icon={triangleAlertGlyph}>
          <strong className="font-semibold">{banners.authLead}</strong>{" "}
          {banners.auth}
        </Banner>
      ) : null}
    </>
  );
}
// The panel's compact banners (F7 §4.2, §8.1): a critical one for an infected file and a warning one when authentication failed.
