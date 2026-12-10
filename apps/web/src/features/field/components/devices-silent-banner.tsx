import { Banner } from "@/components/ui/banner";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { pluralTemplate } from "@/lib/format";

import type { DevicesWords } from "../lib/devices-words";

type DevicesSilentBannerProps = {
  words: DevicesWords["banner"];
  count: number;
};

export function DevicesSilentBanner({
  words,
  count,
}: DevicesSilentBannerProps) {
  return (
    <Banner tone="warning" icon={triangleAlertGlyph} role="status">
      <strong>{pluralTemplate(words.lead, count)}</strong>{" "}
      {pluralTemplate(words.body, count)}
    </Banner>
  );
}
// J16's silent-devices banner (J16 §8): how many phones have not reached CellScribe for 3 days or more, and that their data may be missing.
