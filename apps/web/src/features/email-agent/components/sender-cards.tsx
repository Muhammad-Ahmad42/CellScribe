"use client";

import { Pill } from "@/components/ui/pill";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { SenderViewProps } from "./sender-table";
import { SenderRemoveButton } from "./sender-remove-button";

export function SenderCards(props: SenderViewProps) {
  const { words, rows } = props;
  return (
    <div className="flex flex-col gap-3 tablet:hidden">
      <ul
        aria-label={words.caption}
        className="m-0 flex list-none flex-col p-0"
      >
        {rows.map((row) => (
          <li
            key={row.entry.id}
            className="flex flex-col gap-2 border-t border-border py-3 first:border-t-0"
          >
            <span className="flex flex-wrap items-center gap-2">
              <bdi className="min-w-0 font-medium wrap-anywhere">
                {row.pattern}
              </bdi>
              {row.domain ? (
                <Pill tone="neutral" size="sm">
                  {words.domain}
                </Pill>
              ) : null}
            </span>
            {row.note ? (
              <span className="text-meta text-text-muted">{row.note}</span>
            ) : null}
            <span className="text-meta tabular-nums">
              <span aria-hidden="true">{row.byLine}</span>
              <VisuallyHidden>{row.byLineFull}</VisuallyHidden>
            </span>
            <SenderRemoveButton
              {...props}
              row={row}
              label={words.remove}
              block
            />
          </li>
        ))}
      </ul>
      {props.footer}
    </div>
  );
}
// The allowlist on phones (J10 §10): each sender as a card with its note, "Added by {name} · {date}" and a full-width Remove.
