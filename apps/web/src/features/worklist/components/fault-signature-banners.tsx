import { StaleBanner } from "@/components/feedback/stale-banner";
import { Banner } from "@/components/ui/banner";
import { triangleAlertGlyph } from "@/components/ui/icons";
import type { PartialMark, StaleMark } from "@/lib/store";

import { staleLine } from "../lib/fault-signature-text";
import type { FaultSignatureWords } from "../lib/fault-signature-words";

type FaultSignatureBannersProps = {
  words: FaultSignatureWords;
  zone: string;
  stale: StaleMark | null;
  partial: PartialMark | null;
};

export function FaultSignatureBanners(props: FaultSignatureBannersProps) {
  const { words, zone, stale, partial } = props;
  const { own } = words;
  return (
    <>
      {partial ? (
        <Banner tone="warning" icon={triangleAlertGlyph}>
          <strong className="font-semibold">{own.partialLead}</strong>{" "}
          {own.partialLine}
        </Banner>
      ) : null}
      {stale ? (
        <StaleBanner lead={own.staleLead}>
          {staleLine(own, stale.lastArrivedAt, zone)}
        </StaleBanner>
      ) : null}
    </>
  );
}
// D7's banners above the table (D7 §8): "Some counts are missing" and "Counts may be out of date".
