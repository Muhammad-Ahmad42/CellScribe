"use client";

import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { circleAlertGlyph, triangleAlertGlyph } from "@/components/ui/icons";

import type { AgentSettingsWords } from "../lib/agent-settings-words";
import type { SettingsBanner } from "../lib/settings-failure";

type SettingsSaveBannerProps = {
  words: AgentSettingsWords["form"];
  banner: SettingsBanner | null;
  onVerify?: () => void;
};

export function SettingsSaveBanner(props: SettingsSaveBannerProps) {
  const { words, banner, onVerify } = props;
  if (banner === "mfa") {
    return (
      <Banner tone="warning" icon={triangleAlertGlyph} role="alert">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong className="font-semibold">{words.mfaLead}</strong>{" "}
            {words.mfa}
          </span>
          {onVerify ? (
            <Button type="button" size="sm" onClick={onVerify}>
              {words.mfaAction}
            </Button>
          ) : null}
        </div>
      </Banner>
    );
  }
  if (banner !== "failed" && banner !== "timeout") return null;
  return (
    <Banner tone="critical" icon={circleAlertGlyph} role="alert">
      {banner === "timeout" ? words.timeout : words.saveFailed}
    </Banner>
  );
}
// A failed J10 save above its action row (J10 §8): the time-out or the kept-input line, or the fresh two-step check with Verify again.
