import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { shieldAlertGlyph } from "@/components/ui/icons";

export type FreshCheckWords = {
  mfaLead: string;
  mfa: string;
  verify: string;
};

type FreshCheckBannerProps = {
  words: FreshCheckWords;
  onVerify: () => void;
};

export function FreshCheckBanner({ words, onVerify }: FreshCheckBannerProps) {
  return (
    <Banner tone="warning" icon={shieldAlertGlyph} role="alert">
      <span className="inline-flex flex-wrap items-center gap-2">
        <span>
          <strong className="font-semibold">{words.mfaLead}</strong> {words.mfa}
        </span>
        <Button size="sm" onClick={onVerify}>
          {words.verify}
        </Button>
      </span>
    </Banner>
  );
}
// The "Confirm it's you first." banner (ADR 0010): the API asked for a fresh two-step check; "Verify again" is raised to the caller.
