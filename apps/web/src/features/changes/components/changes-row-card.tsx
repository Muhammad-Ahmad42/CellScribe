import { Card } from "@/components/ui/card";

import { cardLines } from "../lib/changes-text";
import type { ChangesWords } from "../lib/changes-words";
import type { ChangeRow } from "../schemas/changes-schema";
import { ChangesSummary } from "./changes-summary";
import { ChangesVerdictPill } from "./changes-verdict-pill";

type ChangesRowCardProps = {
  workspaceId: string;
  row: ChangeRow;
  zone: string;
  words: ChangesWords;
};

export function ChangesRowCard(props: ChangesRowCardProps) {
  const { workspaceId, row, zone, words } = props;
  const lines = cardLines(row, zone, words);
  return (
    <Card padding="compact" className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-3">
        <ChangesSummary workspaceId={workspaceId} row={row} words={words} />
        <ChangesVerdictPill row={row} zone={zone} words={words} />
      </div>
      <span className="text-secondary tabular-nums">{lines.when}</span>
      <span className="text-secondary text-text-muted tabular-nums">
        {lines.window}
      </span>
    </Card>
  );
}
// One change as a card on a phone (D9 §10): the summary and origin with the verdict pill, "{cells} · done {day}", the window.
