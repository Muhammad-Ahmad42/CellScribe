import { circleCheckGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import type { SendText } from "@/lib/approvals";
import { fillTemplate } from "@/lib/format";

type SendCheckProps = {
  matched: number;
  total: number;
  words: SendText;
  reasonId: string;
};

export function SendCheck({ matched, total, words, reasonId }: SendCheckProps) {
  const held = matched < total;
  return (
    <div className="flex flex-wrap items-center gap-2 text-secondary">
      <Pill
        tone={held ? "warning" : "success"}
        icon={held ? triangleAlertGlyph : circleCheckGlyph}
      >
        {words.numberCheck}
      </Pill>
      <span className="tabular-nums">
        {fillTemplate(words.figures, { matched, total })}
      </span>
      {held ? (
        <span id={reasonId} className="basis-full text-text-muted">
          {words.held}
        </span>
      ) : null}
    </div>
  );
}
// O6's number check (O6 §4, §8): the success pill and its sentence, or the warning pill and why "Approve and send" waits (P61).
