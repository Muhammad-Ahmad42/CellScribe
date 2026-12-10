"use client";

import { type KeyboardEvent, useEffect, useId, useMemo, useRef } from "react";

import { Button } from "@/components/ui/button";
import { slidersHorizontalGlyph } from "@/components/ui/icons";

import { hideToolbar } from "./toolbar-focus";
import { setToolbarView, toolbarView } from "./toolbar-state";
import { ToolbarPanel } from "./toolbar-panel";
import { readToolbarWords } from "./toolbar-words";
import { useToolbarView } from "./use-mock-controls";

export const TOGGLE_KEY = "KeyD";

function useHideShortcut() {
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (!event.altKey || !event.shiftKey || event.code !== TOGGLE_KEY) return;
      event.preventDefault();
      if (toolbarView.getState().hidden) setToolbarView({ hidden: false });
      else hideToolbar();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

export function DevToolbar({ words: raw }: { words: unknown }) {
  const words = useMemo(() => readToolbarWords(raw), [raw]);
  const hidden = useToolbarView((view) => view.hidden);
  const open = useToolbarView((view) => view.open);
  const toggle = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  useHideShortcut();
  const closeOnEscape = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    setToolbarView({ open: false });
    toggle.current?.focus();
  };
  if (hidden) return null;
  return (
    <div
      data-dev-toolbar=""
      className="pointer-events-none fixed inset-x-0 top-0 z-(--z-overlay) mx-auto flex max-h-dvh w-full max-w-card-table flex-col items-center px-4 pt-1 pb-[calc(var(--spacing-bottombar)+var(--spacing-tag)+var(--spacing-2))] tablet:pb-2"
    >
      <Button
        ref={toggle}
        size="sm"
        icon={slidersHorizontalGlyph}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={words.title}
        className="pointer-events-auto shrink-0"
        onClick={() => setToolbarView({ open: !open })}
      >
        {words.toggle}
      </Button>
      {open ? (
        <ToolbarPanel id={panelId} words={words} onKeyDown={closeOnEscape} />
      ) : null}
    </div>
  );
}
// The development toolbar (06 §13): a toggle at the top centre opening its panel, which Escape closes; hidden by choice or Alt+Shift+D.
