import { Banner } from "@/components/ui/banner";
import { circleXGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import type { SaveBanner } from "../lib/column-map-save-flow";
import type { FileFormatsWords } from "../lib/file-formats-words";

type FileFormatsSaveBannerProps = {
  save: SaveBanner;
  words: FileFormatsWords["save"];
};

export function FileFormatsSaveBanner({
  save,
  words,
}: FileFormatsSaveBannerProps) {
  if (save.kind === "failed" || save.kind === "forbidden") {
    return (
      <Banner tone="critical" icon={circleXGlyph} role="alert">
        {save.kind === "failed" ? words.failed : words.forbidden}
      </Banner>
    );
  }
  const partial = save.kind === "partial";
  const body = partial
    ? fillTemplate(words.partialBody, { parts: save.parts.join(", ") })
    : words.conflictBody;
  return (
    <Banner tone="warning" icon={triangleAlertGlyph} role="alert">
      <strong className="font-semibold">
        {partial ? words.partialLead : words.conflictLead}
      </strong>{" "}
      {body}
    </Banner>
  );
}
// J8's save banner (J8 §8): a partial save or a conflict as a warning, a failed or refused save as a critical line; input is kept.
