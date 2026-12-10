import type { FaultSignatureView } from "../hooks/use-fault-signature-view";
import type { SignaturePage } from "../lib/fault-signature-types";
import type { FaultSignatureWords } from "../lib/fault-signature-words";
import { FaultSignatureCard } from "./fault-signature-card";

type FaultSignatureCardsProps = {
  workspaceId: string;
  page: SignaturePage;
  view: FaultSignatureView;
  words: FaultSignatureWords;
};

export function FaultSignatureCards(props: FaultSignatureCardsProps) {
  const { workspaceId, page, view, words } = props;
  return (
    <ul
      aria-label={words.own.tableLabel}
      className="flex flex-col gap-3 tablet:hidden"
    >
      {page.data.map((rule) => (
        <FaultSignatureCard
          key={rule.id}
          workspaceId={workspaceId}
          rule={rule}
          words={words}
          open={view.openId === rule.id}
          wantIssues={view.wantIssues}
          onToggle={() => view.toggle(rule.id)}
          onOpenIssues={() => view.openIssues(rule.id)}
          onIssuesFocused={view.issuesFocused}
        />
      ))}
    </ul>
  );
}
// D7's rules on a phone (D7 §10): one card for each rule in place of the table.
