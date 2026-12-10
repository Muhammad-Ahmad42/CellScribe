import type { ReactNode } from "react";

import type { IntegrationsWords } from "../lib/integrations-words";
import type { Integration } from "../schemas/integrations-schema";

type ConnectionsEmptyProps = {
  rows: Integration[];
  chat: boolean;
  words: IntegrationsWords;
  action: ReactNode;
  children: ReactNode;
};

export function ConnectionsEmpty(props: ConnectionsEmptyProps) {
  const { rows, chat, words, action, children } = props;
  if (rows.length > 0) return children;
  const { cards } = words;
  return (
    <div className="flex flex-col items-start gap-2">
      <span className="font-semibold">{cards.emptyTitle}</span>
      <span className="text-meta text-text-muted">
        {chat ? cards.emptyChat : cards.emptyTicketing}
      </span>
      {action}
    </div>
  );
}
// A connections card with nothing in it (J15 §8): "Nothing connected yet", its line and the card's own small button.
