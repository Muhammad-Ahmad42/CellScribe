"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

import type { DataWords } from "./data-words";

export const BROKEN_MESSAGE = "The sample part was broken on request.";

export function BreakablePart({ words }: { words: DataWords["boundary"] }) {
  const [broken, setBroken] = useState(false);
  if (broken) throw new Error(BROKEN_MESSAGE);
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="m-0 text-body text-text">{words.healthy}</p>
      <Button size="sm" kind="danger-quiet" onClick={() => setBroken(true)}>
        {words.break}
      </Button>
    </div>
  );
}
// A part of the data page that throws while rendering when asked, so its SectionBoundary shows the part's error state.
