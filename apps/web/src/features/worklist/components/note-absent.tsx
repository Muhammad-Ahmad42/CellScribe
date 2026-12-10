import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { statusUnknownGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import type { IssueWords } from "../lib/issue-words";

export function NoteAbsent({ words }: { words: IssueWords }) {
  const { own } = words;
  return (
    <Card
      asChild
      tone="accent"
      padding="screen"
      className="flex flex-col gap-card-loose"
    >
      <section aria-label={own.note}>
        <CardHead title={own.note}>
          <Pill tone="outline" icon={statusUnknownGlyph}>
            {own.noNote}
          </Pill>
        </CardHead>
        <p className="text-secondary">{own.noNoteLine}</p>
      </section>
    </Card>
  );
}
// The Note card when the issue has no note at all (D4 §8): the outline pill and its one line, with no actions.
