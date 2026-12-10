import { Banner } from "@/components/ui/banner";
import { infoGlyph } from "@/components/ui/icons";

import type { ApprovalWords } from "../lib/approval-words";
import type { Autonomy } from "../schemas/approval-schema";

type AgentLevelBannerProps = {
  level: Autonomy;
  words: ApprovalWords["level"];
};

const LINE_OF = {
  observe: "bannerObserve",
  advise: "bannerAdvise",
  act_with_approval: "bannerActWithApproval",
} as const satisfies Record<Autonomy, keyof ApprovalWords["level"]>;

export function AgentLevelBanner({ level, words }: AgentLevelBannerProps) {
  return (
    <Banner tone="info" icon={infoGlyph} compact>
      {words.bannerLead}
      <span className="font-semibold">{words[level]}</span>
      {words[LINE_OF[level]]}
    </Banner>
  );
}
// The agent level's banner (E7 §8, P69): what the email agent does on Observe, Advise or Act with approval.
