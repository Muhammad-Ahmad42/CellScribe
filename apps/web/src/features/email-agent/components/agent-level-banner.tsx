import { Banner } from "@/components/ui/banner";
import { infoGlyph } from "@/components/ui/icons";

import type { OverviewWords } from "../lib/overview-words";
import type { EmailSummary } from "../schemas/email-summary-schema";

type AgentLevelBannerProps = {
  level: EmailSummary["autonomy"];
  words: OverviewWords["level"];
};

const LINE_OF = {
  observe: "observeLine",
  advise: "adviseLine",
  act_with_approval: "act_with_approvalLine",
} as const;

export function AgentLevelBanner({ level, words }: AgentLevelBannerProps) {
  return (
    <Banner tone="info" icon={infoGlyph} compact>
      {words.lead}
      <span className="font-semibold">{words[level]}</span>
      {words[LINE_OF[level]]}
    </Banner>
  );
}
// The agent level's banner (F1 §8, P69): what the email agent does on Observe, Advise or Act with approval.
