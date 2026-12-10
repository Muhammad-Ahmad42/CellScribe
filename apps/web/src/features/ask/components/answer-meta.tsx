import { fillTemplate } from "@/lib/format";

import type { AskWords } from "../lib/ask-words";
import type { Answer } from "../schemas/question";

export function AnswerMeta({
  answer,
  words,
}: {
  answer: Answer;
  words: AskWords["answer"];
}) {
  const check = answer.number_check;
  const rows = [
    { term: words.dataUsed, value: answer.data_used },
    { term: words.notChecked, value: answer.not_checked },
  ].filter((row) => row.value.length > 0);
  return (
    <>
      {check && answer.segments.length > 0 ? (
        <p className="text-secondary tabular-nums">
          <strong className="font-semibold">{words.numberCheck}</strong>{" "}
          {fillTemplate(words.numberCheckLine, {
            matched: String(check.matched),
            total: String(check.total),
          })}
        </p>
      ) : null}
      {rows.length > 0 ? (
        <dl className="m-0 flex flex-col gap-card-tight text-secondary">
          {rows.map((row) => (
            <div key={row.term}>
              <dt className="mb-stack-text text-label tracking-label text-text-muted">
                {row.term}
              </dt>
              <dd className="m-0">{row.value.join(" · ")}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </>
  );
}
// What the answer was checked against (D11 §4; 07 §10): the number check, "Data used" and "Not checked", written by code.
