import { fillTemplate, formatShortDay } from "@/lib/format";

import type { Answer, AnswerStep } from "../schemas/question";
import type { AskWords } from "./ask-words";

type StepWords = AskWords["steps"];

export function stepTitle(step: AnswerStep, words: StepWords): string {
  if (step.kind === "tool" && step.tool) return words.tools[step.tool];
  if (step.kind === "understood") return words.understood;
  if (step.kind === "writing") return words.writing;
  if (step.kind === "checking") return words.checking;
  return words.understood;
}

function understoodLine(answer: Answer): string | null {
  const fields = answer.understood;
  if (!fields) return null;
  const parts = [
    fields.cells.map((cell) => cell.name).join(", "),
    fields.kpis.map((kpi) => kpi.name).join(", "),
    fields.days.map(formatShortDay).join(", "),
  ];
  return parts.filter(Boolean).join(" · ") || null;
}

export function stepDetail(
  step: AnswerStep,
  answer: Answer,
  words: StepWords,
): string | null {
  if (step.kind === "understood") return understoodLine(answer);
  if (step.kind === "checking") {
    const check = answer.number_check;
    if (!check) return null;
    const values = {
      matched: String(check.matched),
      total: String(check.total),
    };
    return fillTemplate(words.matched, values);
  }
  if (step.kind !== "tool") return null;
  const rows =
    step.rows === null
      ? null
      : fillTemplate(words.rows, { rows: step.rows.toLocaleString("en") });
  return [step.detail, rows].filter(Boolean).join(" · ") || null;
}
// The words of D11's steps (D11 §8, Q5): each kind and tool by its label, with what it ran on, its rows and the number check.
