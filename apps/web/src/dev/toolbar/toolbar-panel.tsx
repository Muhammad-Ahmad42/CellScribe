"use client";

import type { KeyboardEventHandler } from "react";

import { ActionsSection } from "./actions-section";
import { AppearanceSection } from "./appearance-section";
import { DataSection } from "./data-section";
import { ErrorsSection } from "./errors-section";
import { PersonSection } from "./person-section";
import type { ToolbarWords } from "./toolbar-words";

interface ToolbarPanelProps {
  id: string;
  words: ToolbarWords;
  onKeyDown: KeyboardEventHandler<HTMLElement>;
}

export function ToolbarPanel({ id, words, onKeyDown }: ToolbarPanelProps) {
  return (
    <section
      id={id}
      aria-label={words.title}
      onKeyDown={onKeyDown}
      className="pointer-events-auto mt-2 flex min-h-0 w-full flex-col gap-4 overflow-y-auto rounded-lg border border-border bg-surface-1 p-4 text-body text-text shadow-(--shadow-overlay)"
    >
      <p className="m-0 text-meta text-text-muted">{words.hint}</p>
      <AppearanceSection words={words} />
      <PersonSection words={words} />
      <DataSection words={words} />
      <ActionsSection words={words} />
      <ErrorsSection words={words} />
    </section>
  );
}
// The open toolbar: a solid scrolling panel with its hint, then appearance, person, mock data, actions and reported errors.
