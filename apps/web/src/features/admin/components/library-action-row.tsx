"use client";

import { Pill } from "@/components/ui/pill";

import { titleId } from "../lib/action-library-ids";
import {
  hintLines,
  type MetaContext,
  metaLine,
  ownerLine,
} from "../lib/action-library-text";
import type { LibraryAction } from "../schemas/library-action-schema";
import { LibraryActionRowButtons } from "./library-action-row-buttons";

type LibraryActionRowProps = {
  action: LibraryAction;
  context: MetaContext;
  codeLine: string | null;
  busy: boolean;
  onEdit: () => void;
  onRetire: () => void;
};

export function LibraryActionRow(props: LibraryActionRowProps) {
  const { action, context, codeLine, busy, onEdit, onRetire } = props;
  const { words } = context;
  const retired = action.retired_at !== null;
  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-2 border-t border-border py-3 first:border-t-0">
      <div className="flex min-w-0 grow basis-approval-text flex-col gap-1 max-tablet:basis-0">
        <span className="flex flex-wrap items-center gap-2">
          <span
            id={titleId(action.id)}
            tabIndex={-1}
            className="font-medium wrap-anywhere focus-visible:focus-ring"
          >
            {action.title}
          </span>
          {retired ? <Pill tone="outline">{words.row.retired}</Pill> : null}
        </span>
        <span className="text-meta text-text-muted">
          {ownerLine(action.owner, action.reference, words)}
        </span>
        {codeLine ? (
          <span className="text-meta text-text-muted">{codeLine}</span>
        ) : null}
        {hintLines(action, words).map((line) => (
          <span key={line} className="text-secondary">
            {line}
          </span>
        ))}
        <span className="text-meta text-text-muted">
          {metaLine(action, context)}
        </span>
      </div>
      {retired ? null : (
        <LibraryActionRowButtons
          {...{ action, busy, onEdit, onRetire }}
          words={words.row}
        />
      )}
    </li>
  );
}
// One J13 action (J13 §4.1): its title, "owner · reference", hints and meta line, then Edit and Retire, or the Retired pill.
