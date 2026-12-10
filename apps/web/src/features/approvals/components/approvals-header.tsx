import { PageHeader } from "@/components/layout/page-header";

import type { ApprovalWords } from "../lib/approval-words";
import { LevelPill } from "./level-pill";

type ApprovalsHeaderProps = { words: ApprovalWords };

export function ApprovalsHeader({ words }: ApprovalsHeaderProps) {
  return (
    <PageHeader
      title={words.title}
      description={words.line}
      metaFigures="proportional"
      actions={<LevelPill words={words.level} />}
    />
  );
}
// E7's header (E7 §4.1): "Approvals", its line, and the email agent's level.
