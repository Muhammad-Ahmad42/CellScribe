import { FigureLink } from "@/components/ui/figure-link";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";

import { figureText, fillWords } from "../lib/format-figures";
import type { IssueWords } from "../lib/issue-words";
import type { Note } from "../lib/worklist-types";

type NoteFactsProps = {
  fallback: NonNullable<Note["fallback"]>;
  words: IssueWords;
  onFigure: (factId: string) => void;
};

export function NoteFacts({ fallback, words, onFigure }: NoteFactsProps) {
  const { own, shared } = words;
  const head = (
    <>
      <TableHeadCell>{own.fact}</TableHeadCell>
      <TableHeadCell numeric>{own.value}</TableHeadCell>
    </>
  );
  return (
    <>
      <p className="text-prose">{fallback.sentence}</p>
      <Table density="compact" scroll={false} head={head}>
        {fallback.facts.map((fact) => {
          const text =
            fact.value === null
              ? shared.dash
              : figureText(fact.value, fact.unit);
          return (
            <TableRow key={fact.fact_id}>
              <TableCell className="whitespace-normal">{fact.label}</TableCell>
              <TableCell numeric>
                <FigureLink
                  variant="note"
                  aria-haspopup="dialog"
                  aria-label={fillWords(own.figureName, { figure: text })}
                  onClick={() => onFigure(fact.fact_id)}
                >
                  {text}
                </FigureLink>
              </TableCell>
            </TableRow>
          );
        })}
      </Table>
    </>
  );
}
// The note after two failed checks (D4 §4.3; 07 §10): the API's fixed sentence and a compact table of facts, each a figure link.
