"use client";

import { useId } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { FigureLink } from "@/components/ui/figure-link";
import { Icon } from "@/components/ui/icon";
import {
  chevronRightGlyph,
  circleCheckGlyph,
  clockGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { PreviewWords } from "../lib/report-preview-words";
import type { ReportSheetNote } from "../schemas/report-sheet-schema";
import { ReportNoteFacts } from "./report-note-facts";

const SEPARATOR = " · ";

type ReportNoteProps = {
  workspaceId: string;
  note: ReportSheetNote;
  words: PreviewWords;
  onFigure: (factId: string) => void;
};

export function ReportNote({
  workspaceId,
  note,
  words,
  onFigure,
}: ReportNoteProps) {
  const headId = useId();
  const canOpen = useCan("issues.read");
  const { note: own } = words;
  const approved = note.state === "approved";
  const { matched, total } = note.number_check;
  const meta = [
    { term: own.dataUsed, value: note.data_used },
    { term: own.notChecked, value: note.not_checked },
  ].filter((row) => row.value.length > 0);
  return (
    <article
      aria-labelledby={headId}
      className="flex flex-col gap-3 border-t border-border px-card-inline py-4 first:border-t-0"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={headId} className="text-card-heading">
          <span className="font-semibold">{note.cell_name}</span>
          {SEPARATOR}
          {note.kpi_name}
        </h3>
        <Pill
          tone={approved ? "success" : "neutral"}
          icon={approved ? circleCheckGlyph : clockGlyph}
        >
          {approved ? own.approved : own.pending}
        </Pill>
      </div>
      {note.fallback ? (
        <ReportNoteFacts
          fallback={note.fallback}
          words={words}
          onFigure={onFigure}
        />
      ) : (
        <p className="text-prose">
          {note.body.map((part, index) => {
            if ("text" in part) return part.text;
            if (part.figure.check === "held") return null;
            const { text, fact_id: factId } = part.figure;
            return (
              <FigureLink
                key={index}
                variant="note"
                className="normal-nums"
                aria-haspopup="dialog"
                aria-label={fillTemplate(own.figure, { figure: text })}
                onClick={() => onFigure(factId)}
              >
                {text}
              </FigureLink>
            );
          })}
        </p>
      )}
      <p className="inline-flex items-center gap-stack-tight text-secondary">
        <Icon glyph={circleCheckGlyph} className="text-success" />
        {fillTemplate(own.check, { matched, total })}
      </p>
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-secondary">
        {meta.map((row) => (
          <div key={row.term} className="contents">
            <dt className="text-text-muted">{row.term}</dt>
            <dd className="m-0">{row.value.join(" · ")}</dd>
          </div>
        ))}
      </dl>
      {canOpen ? (
        <Button asChild kind="tertiary" size="sm" className="self-start">
          <Link
            href={hrefFor("worklist.issue", {
              workspaceId,
              issueId: note.issue_id,
            })}
          >
            {own.open}
            <Icon glyph={chevronRightGlyph} />
          </Link>
        </Button>
      ) : null}
    </article>
  );
}
// One note of the Notes sheet (G2 §4.3): head and pill, checked text, number check, data used, not checked.
