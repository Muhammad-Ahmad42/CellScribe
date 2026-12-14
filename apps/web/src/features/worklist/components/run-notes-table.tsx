"use client";

import { useId } from "react";

import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { now } from "@/lib/clock";
import { useCan } from "@/lib/session";
import { mergeClasses } from "@/lib/styling/variants";

import { useRunNotes } from "../hooks/use-list-reads";
import { fillWords, waitedText } from "../lib/format-figures";
import type { NoteListItem } from "../lib/worklist-types";
import type { RunNotesWords } from "../lib/worklist-words";
import { EmptyPart } from "./empty-part";
import { CheckPill } from "./check-pill";
import { NoteAction } from "./note-action";
import { RunNotesGrid } from "./run-notes-grid";

export type RunNotesTableProps = {
  workspaceId: string;
  runId: string;
  words: RunNotesWords;
  className?: string;
};

export function RunNotesTable({
  workspaceId,
  runId,
  words,
  className,
}: RunNotesTableProps) {
  const allowed = useCan("notes.read");
  const { resource, retry } = useRunNotes(workspaceId, runId, allowed);
  const titleId = useId();
  const { own } = words;
  const frame = mergeClasses(
    "flex min-w-0 grow-2 basis-split-main flex-col overflow-hidden",
    className,
  );
  if (!allowed || resource.error?.kind === "permission") return null;
  if (resource.status === "error") {
    return (
      <PartError
        className={frame}
        title={own.error}
        error={resource.error}
        access={words.states}
        onRetry={retry}
      />
    );
  }
  const at = now();
  const waited = (note: NoteListItem) =>
    note.requested_at === null ? "—" : waitedText(note.requested_at, at, own);
  const notes = resource.data?.page.data ?? [];
  return (
    <Card asChild padding="none" className={frame}>
      <section
        aria-labelledby={titleId}
        aria-busy={resource.data ? undefined : true}
      >
        <div className="flex flex-col px-card-inline pt-card-head-start pb-card-tight">
          <h2 id={titleId} className="text-card-heading">
            {own.heading}
          </h2>
          <span className="text-meta text-text-muted">{own.line}</span>
        </div>
        {!resource.data ? (
          <div className="flex flex-col gap-2 px-card-inline pb-4">
            {[0, 1, 2, 3, 4, 5].map((key) => (
              <Skeleton key={key} className="h-table-row-compact w-full" />
            ))}
          </div>
        ) : resource.status === "empty" ? (
          <EmptyPart
            title={own.emptyTitle}
            line={resource.data.anyNotes ? own.emptyReviewed : own.emptyNone}
          />
        ) : (
          <>
            <RunNotesGrid
              workspaceId={workspaceId}
              notes={notes}
              waited={waited}
              words={words}
              labelledBy={titleId}
            />
            <ul className="flex flex-col gap-2 px-4 pb-4 tablet:hidden">
              {notes.map((note) => (
                <li key={note.id}>
                  <Card
                    tone="flat"
                    className="flex flex-col gap-stack-tight px-card-compact-inline py-3"
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-semibold">
                        {note.cell_name}
                        {fillWords(own.kpiAfter, { kpi: note.kpi_short_name })}
                      </span>
                      <CheckPill note={note} words={words} />
                    </span>
                    <span className="text-meta text-text-muted">
                      {fillWords(own.cardLine, {
                        approver: note.waiting_for_you
                          ? own.you
                          : (note.approver_name ?? "—"),
                        time: waited(note),
                      })}
                    </span>
                    <NoteAction
                      workspaceId={workspaceId}
                      note={note}
                      words={words}
                      block
                    />
                  </Card>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </Card>
  );
}
// E6's notes waiting for review (E6 §4 to §8; P155): its own read, the table or phone cards, and its empty, loading and error forms.
