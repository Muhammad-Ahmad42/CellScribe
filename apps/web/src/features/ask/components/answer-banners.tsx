import { PartialData } from "@/components/feedback/partial-data";
import { StaleBanner } from "@/components/feedback/stale-banner";
import { Banner } from "@/components/ui/banner";
import { Icon } from "@/components/ui/icon";
import { statusUnknownGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { fillTemplate, formatClock, formatInstantDay } from "@/lib/format";

import type { AskWords } from "../lib/ask-words";
import type { Answer } from "../schemas/question";

type AnswerBannersProps = {
  answer: Answer;
  zone: string;
  words: AskWords["answer"];
};

function partialOf(answer: Answer, words: AskWords["answer"]) {
  const mark = answer.partial;
  if (!mark) return null;
  const missing =
    mark.missing?.join(" · ") ||
    fillTemplate(words.partialFiles, {
      loaded: String(mark.files_loaded),
      expected: String(mark.files_expected),
    });
  return fillTemplate(words.partialBody, { missing });
}

export function AnswerBanners({ answer, zone, words }: AnswerBannersProps) {
  const held = answer.facts_only;
  const partial = partialOf(answer, words);
  const stale = answer.stale;
  return (
    <>
      {held ? (
        <Banner tone="warning" compact icon={triangleAlertGlyph}>
          <strong className="font-semibold">{words.heldLead}</strong>{" "}
          {held.reason === "number_check"
            ? words.heldNumberCheck
            : words.heldModel}
        </Banner>
      ) : null}
      {stale ? (
        <StaleBanner lead={words.staleLead}>
          {fillTemplate(words.staleBody, {
            day: formatInstantDay(stale.last_file_at, zone),
            time: formatClock(stale.last_file_at, zone),
            zone,
          })}
        </StaleBanner>
      ) : null}
      {partial ? (
        <PartialData label={words.partialLead} status={partial} />
      ) : null}
      {answer.not_enough_data ? (
        <p className="flex items-start gap-2 text-secondary">
          <Icon
            glyph={statusUnknownGlyph}
            label={words.notEnough}
            className="mt-icon-nudge text-text-muted"
          />
          <span>{answer.not_enough_data.reason}</span>
        </p>
      ) : null}
    </>
  );
}
// The answer's marks (D11 §8): held back to its facts, stale data, missing data, and the reason CellScribe does not guess.
