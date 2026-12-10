import { Banner } from "@/components/ui/banner";
import { circleCheckGlyph, circleXGlyph } from "@/components/ui/icons";
import { displayName, fillTemplate } from "@/lib/format";

import { atValues } from "../lib/change-proposal-text";
import type { ProposalWords } from "../lib/change-proposal-words";
import type { ChangeProposal } from "../schemas/change-proposal-schema";
import { ProposalExpiredBanner } from "./proposal-expired-banner";

type ProposalOutcomeBannerProps = {
  proposal: ChangeProposal;
  zone: string;
  words: ProposalWords;
};

export function ProposalOutcomeBanner(props: ProposalOutcomeBannerProps) {
  const { proposal, zone, words } = props;
  const { banners } = words;
  const { decided_by, decided_at, reason_label } = proposal.approval;
  if (proposal.status === "expired") {
    return <ProposalExpiredBanner {...props} />;
  }
  if (proposal.status === "pending" || !decided_at) return null;
  const approved = proposal.status === "approved";
  const lead = approved ? banners.approvedLead : banners.rejectedLead;
  const line = approved ? banners.approved : banners.rejected;
  return (
    <Banner
      tone={approved ? "success" : "info"}
      icon={approved ? circleCheckGlyph : circleXGlyph}
    >
      <strong>
        {fillTemplate(lead, { name: displayName(decided_by?.name ?? "") })}
      </strong>{" "}
      {fillTemplate(line, atValues(decided_at, zone))}
      {!approved && reason_label ? (
        <span className="block text-meta text-text-muted">
          {fillTemplate(banners.reason, { reason: reason_label })}
        </span>
      ) : null}
    </Banner>
  );
}
// D14's outcome (D14 §8): who approved or rejected and when, the rejection's reason, or that the proposal expired.
