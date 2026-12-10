"use client";

import { ViewOnlyBanner } from "@/components/feedback/view-only-banner";
import { useCan } from "@/lib/session";

import type { QuarantineWords } from "../lib/quarantine-words";

const ACTIONS = {
  anyOf: ["quarantine.release", "quarantine.delete", "agent_settings.manage"],
} as const;

export function QuarantineBanner({ words }: { words: QuarantineWords }) {
  const canAct = useCan(ACTIONS);
  if (canAct) return null;
  return (
    <ViewOnlyBanner lead={words.states.viewOnlyLead}>
      {words.states.viewOnly}
    </ViewOnlyBanner>
  );
}
// F7's view-only line (F7 §8), shown when the role holds none of release, delete and allowlist changes.
