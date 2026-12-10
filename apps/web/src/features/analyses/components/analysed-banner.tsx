import { Banner } from "@/components/ui/banner";
import { infoGlyph } from "@/components/ui/icons";
import { fillTemplate, formatDayWithYear, pluralTemplate } from "@/lib/format";

import type { Analysed } from "../lib/analysed-days";
import type { StartWords } from "../lib/start-words";

type AnalysedBannerProps = {
  analysed: NonNullable<Analysed>;
  words: StartWords["analysed"];
};

export function AnalysedBanner({ analysed, words }: AnalysedBannerProps) {
  const one = analysed.kind === "one";
  const lead = one
    ? fillTemplate(words.oneLead, { day: formatDayWithYear(analysed.day) })
    : fillTemplate(words.severalLead, { count: analysed.count });
  const body = one
    ? pluralTemplate(words.oneBody, analysed.files)
    : words.severalBody;
  return (
    <Banner tone="info" icon={infoGlyph}>
      <strong className="font-semibold">{lead}</strong> {body}
    </Banner>
  );
}
// E2's banner for a day already analysed (E2 §8, board glass): the day, or how many days, and that the results stay until the new run.
