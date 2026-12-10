import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { infoGlyph, triangleAlertGlyph } from "@/components/ui/icons";

import { dayTime, fill } from "../lib/verification-figures";
import type { ChangeDetail, Verification } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";

type ChangeDetailBannersProps = {
  change: ChangeDetail;
  verification: Verification | null;
  conflict: boolean;
  zone: string;
  words: VerificationWords;
  onShowLatest: () => void;
};

const leadLine = (lead: string, line: string) => (
  <p>
    <strong className="font-semibold">{lead}</strong> {line}
  </p>
);

export function ChangeDetailBanners(props: ChangeDetailBannersProps) {
  const { change, verification, conflict, zone, words } = props;
  const { banners } = words;
  const earlier = verification && !verification.latest ? verification : null;
  const shown = change.verifications[0];
  return (
    <>
      {earlier ? (
        <Banner icon={infoGlyph} className="flex-wrap items-center">
          <span className="flex flex-wrap items-center gap-x-3">
            {fill(banners.earlier, dayTime(earlier.decided_at, zone))}
            <Button kind="tertiary" size="sm" onClick={props.onShowLatest}>
              {banners.showLatest}
            </Button>
          </span>
        </Banner>
      ) : null}
      {change.running && shown ? (
        <Banner icon={infoGlyph}>
          {leadLine(
            banners.runningLead,
            fill(banners.runningLine, dayTime(shown.decided_at, zone)),
          )}
        </Banner>
      ) : null}
      {verification?.partial ? (
        <Banner tone="warning" icon={triangleAlertGlyph}>
          {leadLine(
            fill(banners.partialLead, {
              count: verification.partial.missing_hours,
            }),
            banners.partialLine,
          )}
        </Banner>
      ) : null}
      {conflict ? (
        <Banner tone="warning" icon={triangleAlertGlyph} role="status">
          {banners.conflict}
        </Banner>
      ) : null}
    </>
  );
}
// D10's banners (D10 §4, §8): an earlier verdict with Show the latest, running again, hours missing, and the 412 conflict.
