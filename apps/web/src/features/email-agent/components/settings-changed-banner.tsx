import { Banner } from "@/components/ui/banner";
import { triangleAlertGlyph } from "@/components/ui/icons";

import type { AgentSettingsWords } from "../lib/agent-settings-words";

type SettingsChangedBannerProps = {
  words: AgentSettingsWords["form"];
  shown: boolean;
};

export function SettingsChangedBanner({
  words,
  shown,
}: SettingsChangedBannerProps) {
  if (!shown) return null;
  return (
    <Banner tone="warning" icon={triangleAlertGlyph} role="alert">
      <strong className="font-semibold">{words.changedLead}</strong>{" "}
      {words.changed}
    </Banner>
  );
}
// J10's changed banner at the top of a panel (J10 §8): after a 412, the input kept, saving again replaces the newer settings.
