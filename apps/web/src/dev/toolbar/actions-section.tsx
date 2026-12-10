"use client";

import { Button } from "@/components/ui/button";
import { EVENTS_FIXTURE_NAMES, emitMockEvent } from "@/lib/realtime/mocks";

import { bringSessionEndClose, endSessionNow } from "./session-end";
import { hideToolbar } from "./toolbar-focus";
import { resetAndReload } from "./toolbar-state";
import { nameOf, type ToolbarWords } from "./toolbar-words";

export function ActionsSection({ words }: { words: ToolbarWords }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="m-0 text-label tracking-label text-text-muted">
        {words.sections.actions}
      </h3>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={bringSessionEndClose}>
          {words.endingSoon}
        </Button>
        <Button size="sm" kind="danger-quiet" onClick={endSessionNow}>
          {words.endNow}
        </Button>
      </div>
      <div
        role="group"
        aria-label={words.events}
        className="flex flex-wrap gap-2"
      >
        {EVENTS_FIXTURE_NAMES.map((name) => (
          <Button key={name} size="sm" onClick={() => emitMockEvent(name)}>
            {nameOf(words.eventNames, name)}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" kind="tertiary" onClick={() => resetAndReload()}>
          {words.resetChoices}
        </Button>
        <Button size="sm" kind="tertiary" onClick={hideToolbar}>
          {words.hide}
        </Button>
      </div>
    </section>
  );
}
// The toolbar's actions: bring the session's end close or end it, play each mock live event, reset every choice, hide the toolbar.
