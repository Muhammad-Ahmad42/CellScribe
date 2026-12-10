import { Banner } from "@/components/ui/banner";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { fillTemplate, formatInstantDayWithYear } from "@/lib/format";

import type { ProposalWords } from "../lib/change-proposal-words";
import type { ChangeProposal } from "../schemas/change-proposal-schema";

type ProposalExpiredBannerProps = {
  proposal: ChangeProposal;
  zone: string;
  words: ProposalWords;
};

export function ProposalExpiredBanner(props: ProposalExpiredBannerProps) {
  const { proposal, zone, words } = props;
  const { expires_at, decided_at } = proposal.approval;
  const when = expires_at ?? decided_at;
  const day = when ? formatInstantDayWithYear(when, zone) : "";
  return (
    <Banner tone="warning" icon={triangleAlertGlyph}>
      <strong>{words.banners.expiredLead}</strong>{" "}
      {fillTemplate(words.banners.expired, { day })}
    </Banner>
  );
}
// D14's expired banner (D14 §8): the day the proposal expired and what to do next.
