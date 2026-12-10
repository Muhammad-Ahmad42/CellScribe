import { RuleRow } from "@/components/ui/rule-row";
import { Skeleton } from "@/components/ui/skeleton";
import type { ReadView } from "@/lib/reads";

import type { OverviewWords } from "../lib/overview-words";
import type { EmailSummary } from "../schemas/email-summary-schema";

type AgentLevelRowProps = {
  summary: ReadView<EmailSummary>;
  words: OverviewWords;
};

export function AgentLevelRow({ summary, words }: AgentLevelRowProps) {
  const { status, data } = summary.resource;
  const item = words.mailbox.rows.level;
  if (status === "error") {
    return <RuleRow described item={item} approver={words.dash} />;
  }
  const approver = data ? (
    words.level[data.autonomy]
  ) : (
    <Skeleton className="h-icon-lg w-12" />
  );
  return <RuleRow described item={item} approver={approver} />;
}
// The agent level's row in F1's side card (F1 §4): the level's word, a dash if the summary failed, a skeleton while it loads.
