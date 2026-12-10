import type { AccessWords } from "@/components/feedback/access-words";

import type { DocumentView } from "../lib/knowledge-view";
import type { KnowledgeWords } from "../lib/knowledge-words";
import { KnowledgeCard } from "./knowledge-card";

type KnowledgeCardsProps = {
  workspaceId: string;
  rows: readonly DocumentView[];
  words: KnowledgeWords;
  access: AccessWords;
};

export function KnowledgeCards(props: KnowledgeCardsProps) {
  const { workspaceId, rows, words, access } = props;
  return (
    <ul className="flex flex-col gap-2 px-4 pb-4 tablet:hidden">
      {rows.map((view) => (
        <li key={view.id}>
          <KnowledgeCard {...{ workspaceId, view, words, access }} />
        </li>
      ))}
    </ul>
  );
}
// D12's rows as cards on a phone (D12 §10), one list item each; the table hides at the same width.
