import {
  fillTemplate,
  formatClock,
  formatFigure,
  formatInstantDay,
} from "@/lib/format";

import type { AnswerFact, AnswerSegment } from "../schemas/question";
import type { AskWords } from "./ask-words";

type FactSource = AnswerFact["sources"][number];

export function figureText(fact: AnswerFact, zone: string): string | null {
  if (fact.value !== null && fact.unit) {
    return formatFigure(fact.value, fact.unit);
  }
  return fact.at ? formatClock(fact.at, zone) : null;
}

export function factOf(
  segment: AnswerSegment,
  facts: readonly AnswerFact[],
): AnswerFact | null {
  if (!("fact_id" in segment)) return null;
  return facts.find((fact) => fact.id === segment.fact_id) ?? null;
}

function labelOn(fact: AnswerFact, words: AskWords["answer"]): string {
  if (!fact.cell) return fact.label;
  const [kpi, ...rest] = fact.label.split(", ");
  const on = fillTemplate(words.figureOn, {
    kpi: kpi ?? "",
    cell: fact.cell.name,
  });
  return [on, ...rest].join(", ");
}

export function figureName(
  fact: AnswerFact,
  figure: string,
  words: AskWords["answer"],
): string {
  return fillTemplate(words.figureName, {
    figure,
    label: labelOn(fact, words),
  });
}

export function sourceText(
  source: FactSource,
  words: AskWords["figures"],
): string | null {
  const file = source.file ?? "";
  if (source.row !== null) {
    return fillTemplate(words.row, {
      file,
      row: source.row.toLocaleString("en"),
    });
  }
  if (source.rows !== null) {
    return fillTemplate(words.rows, { file, rows: String(source.rows) });
  }
  if (source.load_id) {
    return fillTemplate(words.load, { file, load: source.load_id.slice(0, 8) });
  }
  return source.file;
}

export function periodText(
  fact: AnswerFact,
  zone: string,
  words: AskWords["figures"],
): string {
  const from = formatInstantDay(fact.period.from, zone);
  const last = new Date(Date.parse(fact.period.to) - 1).toISOString();
  return fillTemplate(words.period, { from, to: formatInstantDay(last, zone) });
}
// D11's figures (INV · E): a figure's value and unit from its fact, never from the model's words, its spoken name and its source rows.
