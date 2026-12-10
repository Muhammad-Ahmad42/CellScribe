"use client";

import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { plusGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import { addIdFor, cardHeadingId, editId } from "../lib/action-library-ids";
import { countLine, type MetaContext } from "../lib/action-library-text";
import type { CauseCardView } from "../lib/action-library-view";
import type { LibraryAction } from "../schemas/library-action-schema";
import { LibraryActionRow } from "./library-action-row";

type CauseCardProps = {
  card: CauseCardView;
  context: MetaContext;
  canAdd: boolean;
  busyId: string | null;
  editingId: string | null;
  editForm: (action: LibraryAction) => ReactNode;
  onAdd: (cause: string, opener: string) => void;
  onEdit: (action: LibraryAction) => void;
  onRetire: (action: LibraryAction, then: string) => void;
};

function titleOf({ family, cause }: CauseCardView, context: MetaContext) {
  const { card } = context.words;
  if (family === null || cause === null) return card.orphanTitle;
  return fillTemplate(card.title, { family, cause });
}

export function ActionLibraryCauseCard(props: CauseCardProps) {
  const { card, context, canAdd, busyId, editingId, editForm } = props;
  const { words } = context;
  const title = titleOf(card, context);
  const headingId = cardHeadingId(card.key);
  const add = (className: string) =>
    canAdd && card.code ? (
      <Button
        id={addIdFor(card.key)}
        kind="tertiary"
        size="sm"
        icon={plusGlyph}
        className={className}
        aria-label={fillTemplate(words.addFor, { cause: title })}
        onClick={() => props.onAdd(card.code ?? "", addIdFor(card.key))}
      >
        {words.add}
      </Button>
    ) : null;
  const nextOf = (index: number) => {
    const next = card.actions[index + 1] ?? card.actions[index - 1];
    return next ? editId(next.id) : headingId;
  };
  return (
    <Card asChild padding="screen" className="flex flex-col gap-3">
      <section aria-labelledby={headingId}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 id={headingId} tabIndex={-1} className="text-card-heading">
            {title}
          </h2>
          <span className="text-meta text-text-muted">
            {countLine(card.actions.length, words)}
          </span>
          {add("ms-auto -me-2")}
        </div>
        {card.actions.length === 0 ? (
          <div className="flex flex-col items-start gap-1">
            <p className="text-secondary text-text-muted">{words.card.none}</p>
            {add("-ms-3")}
          </div>
        ) : (
          <ul className="flex flex-col">
            {card.actions.map((action, index) =>
              action.id === editingId ? (
                <li
                  key={action.id}
                  className="border-t border-border py-3 first:border-t-0"
                >
                  {editForm(action)}
                </li>
              ) : (
                <LibraryActionRow
                  key={action.id}
                  action={action}
                  context={context}
                  codeLine={
                    card.code === null
                      ? fillTemplate(words.card.orphanCode, {
                          code: action.cause_code,
                        })
                      : null
                  }
                  busy={busyId === action.id}
                  onEdit={() => props.onEdit(action)}
                  onRetire={() => props.onRetire(action, nextOf(index))}
                />
              ),
            )}
          </ul>
        )}
      </section>
    </Card>
  );
}
// One J13 cause card (J13 §4.1): "{family} · {cause}" with its count and add, then its rows, a row being edited, or "No actions".
