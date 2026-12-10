import { Banner } from "@/components/ui/banner";
import { circleXGlyph } from "@/components/ui/icons";

import type { SaveBanner } from "../lib/notification-preferences-failure";
import type { PreferencesWords } from "../lib/notification-preferences-words";

type NotificationPreferencesBannerProps = {
  banner: SaveBanner | null;
  words: PreferencesWords;
};

export function NotificationPreferencesBanner({
  banner,
  words,
}: NotificationPreferencesBannerProps) {
  if (!banner) return null;
  return (
    <Banner tone="critical" icon={circleXGlyph} role="alert">
      {words[banner]}
    </Banner>
  );
}
// J2's save banner (J2 §8): the critical line for a failed save, a time-out, or a refusal, above the card.
