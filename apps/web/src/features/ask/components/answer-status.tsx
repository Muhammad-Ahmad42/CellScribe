import { Confidence } from "@/components/ui/confidence";
import { statusUnknownGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate } from "@/lib/format";

import type { AskWords } from "../lib/ask-words";
import type { Answer } from "../schemas/question";

type AnswerStatusProps = {
  answer: Answer | null;
  words: AskWords["answer"];
};

export function AnswerStatus({ answer, words }: AnswerStatusProps) {
  if (!answer || answer.status === "running") {
    return <Pill tone="neutral">{words.answering}</Pill>;
  }
  if (answer.status === "not_enough_data") {
    return (
      <Pill tone="outline" icon={statusUnknownGlyph}>
        {words.notEnough}
      </Pill>
    );
  }
  if (answer.status === "facts_only") {
    return (
      <Pill tone="warning" icon={triangleAlertGlyph}>
        {words.held}
      </Pill>
    );
  }
  const sure = answer.confidence;
  if (!sure) return null;
  const values = { word: sure.word, pct: String(sure.pct) };
  return (
    <Confidence value={sure.pct}>
      <VisuallyHidden>
        {fillTemplate(words.confidenceName, values)}
      </VisuallyHidden>
      <span aria-hidden="true">{fillTemplate(words.confidence, values)}</span>
    </Confidence>
  );
}
// The answer's status at the end of its head (D11 §8): Answering, Not enough data, Held back, or how sure as "High · 82%".
