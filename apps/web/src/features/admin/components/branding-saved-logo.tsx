import { RuleRow } from "@/components/ui/rule-row";
import { displayName } from "@/lib/format";

import { logoSizeLine, logoUploadedLine } from "../lib/branding-text";
import type { BrandingWords } from "../lib/branding-words";
import type { BrandingLogo } from "../schemas/branding-schema";

type BrandingSavedLogoProps = {
  logo: BrandingLogo;
  zone: string;
  words: BrandingWords;
};

export function BrandingSavedLogo({
  logo,
  zone,
  words,
}: BrandingSavedLogoProps) {
  const { card } = words;
  return (
    <dl className="flex flex-col">
      <RuleRow
        described
        item={card.file}
        approver={displayName(logo.file_name)}
      />
      <RuleRow
        described
        item={card.size}
        approver={
          <span className="tabular-nums">{logoSizeLine(logo, words)}</span>
        }
      />
      <RuleRow
        described
        item={card.uploaded}
        approver={logoUploadedLine(logo, zone, words)}
      />
    </dl>
  );
}
// J20's saved logo (J20 §4, §8): its file, its size and pixels, and who uploaded it when, as RuleRows in a description list.
