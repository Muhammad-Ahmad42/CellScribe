"use client";

import { parseAsString, useQueryState } from "nuqs";
import { type ComponentProps, createElement, useState } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { createChunk } from "@/lib/chunks";

import { useReturnFocus } from "../hooks/use-return-focus";
import type { FigureSourceWords } from "../lib/figure-source-words";
import type { PartWords } from "../lib/worklist-words";
import type { FigureSourceDialog } from "./figure-source-dialog";

const dialog = createChunk<ComponentProps<typeof FigureSourceDialog>>(
  async () => (await import("./figure-source-dialog")).FigureSourceDialog,
);

export type FigureSourceProps = {
  workspaceId: string;
  words: PartWords<FigureSourceWords>;
};

export function FigureSource({ workspaceId, words }: FigureSourceProps) {
  const [figure, setFigure] = useQueryState("figure", parseAsString);
  const [held, setHeld] = useState<string | null>(null);
  if (figure && figure !== held) setHeld(figure);
  const close = () => void setFigure(null, { history: "replace" });
  const view = useOpenedPart(dialog, {
    open: figure !== null,
    failed: words.own.openFailed,
    onFailed: close,
  });
  const onCloseFocus = useReturnFocus(figure !== null);
  if (!view || !held) return null;
  return createElement(view, {
    workspaceId,
    factId: held,
    open: figure !== null,
    words,
    onClose: close,
    onCloseFocus,
  });
}
// O5's host (O5 §1, §3): reads ?figure= and opens the figure's source from its own chunk; closing removes the parameter and returns focus.
