"use client";

import { FigureLink } from "@/components/ui/figure-link";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { fillTemplate, formatFigure } from "@/lib/format";

import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";

type ReplyFallbackProps = {
  fallback: NonNullable<Reply["draft"]["fallback"]>;
  words: ReplyWords["draft"];
  onFigure: (factId: string, trigger: HTMLElement) => void;
};

const DASH = "—";

export function ReplyFallback({
  fallback,
  words,
  onFigure,
}: ReplyFallbackProps) {
  const head = (
    <>
      <TableHeadCell>{words.fact}</TableHeadCell>
      <TableHeadCell numeric>{words.value}</TableHeadCell>
    </>
  );
  return (
    <div className="flex flex-col gap-3 text-prose wide:max-w-running-text">
      <p>{fallback.sentence}</p>
      <Table
        head={head}
        density="compact"
        scroll={false}
        aria-label={words.fact}
      >
        {fallback.facts.map((fact) => {
          const shown =
            fact.value === null ? DASH : formatFigure(fact.value, fact.unit);
          return (
            <TableRow key={fact.fact_id}>
              <TableCell>{fact.label}</TableCell>
              <TableCell numeric>
                <FigureLink
                  variant="reply"
                  className="bg-figure-ref hover:bg-figure-ref-hover"
                  aria-haspopup="dialog"
                  aria-label={fillTemplate(words.figureName, { figure: shown })}
                  onClick={(event) =>
                    onFigure(fact.fact_id, event.currentTarget)
                  }
                >
                  {shown}
                </FigureLink>
              </TableCell>
            </TableRow>
          );
        })}
      </Table>
    </div>
  );
}
// The fallback after two failed checks (F5 §4.3): the API's fixed sentence, then a compact facts table, each value a link to its rows.
