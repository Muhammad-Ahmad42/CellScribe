"use client";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { AgentSettingsWords } from "../lib/agent-settings-words";
import type { SettingsBanner } from "../lib/settings-failure";
import { SettingsSaveBanner } from "./settings-save-banner";

type SettingsFormActionsProps = {
  words: AgentSettingsWords["form"];
  banner: SettingsBanner | null;
  busy: boolean;
  dirty: boolean;
  allowed: boolean;
  reason?: string;
  onDiscard: () => void;
  onVerify?: () => void;
};

export function SettingsFormActions(props: SettingsFormActionsProps) {
  const { words, busy, dirty, allowed, reason, onDiscard } = props;
  return (
    <div className="flex flex-col gap-3">
      <SettingsSaveBanner
        words={words}
        banner={props.banner}
        onVerify={props.onVerify}
      />
      <div className="flex flex-wrap items-center gap-3 max-tablet:flex-col max-tablet:items-stretch">
        <ActionButton
          type="submit"
          kind="primary"
          loading={busy}
          aria-busy={busy || undefined}
          allowed={allowed && dirty && !busy}
          reason={allowed ? undefined : reason}
        >
          {words.save}
        </ActionButton>
        <Button
          type="button"
          kind="tertiary"
          disabled={!dirty || busy}
          onClick={onDiscard}
        >
          {words.discard}
        </Button>
        <span className="text-meta text-text-muted">{words.auditLine}</span>
      </div>
      <VisuallyHidden role="status">
        {busy ? words.saving : null}
      </VisuallyHidden>
    </div>
  );
}
// A J10 form's action row (J10 §4, §8): the failed-save banner, Save changes busy while it runs, Discard changes and the audit line.
