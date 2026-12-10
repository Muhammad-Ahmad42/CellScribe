"use client";

import { useEffect, useRef, useState } from "react";

import { searchGlyph } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";

const PAUSE_MS = 300;

type WorklistSearchProps = {
  value: string;
  label: string;
  onSearch: (text: string) => void;
};

export function WorklistSearch({
  value,
  label,
  onSearch,
}: WorklistSearchProps) {
  const [text, setText] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const later = (next: string) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => onSearch(next), PAUSE_MS);
  };
  return (
    <span className="w-full tablet:w-(--container-stat-grid)">
      <Input
        type="search"
        icon={searchGlyph}
        aria-label={label}
        placeholder={label}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          later(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          if (timer.current) clearTimeout(timer.current);
          onSearch(text);
        }}
      />
    </span>
  );
}
// D2's "Find a cell" (D2 §7): typing searches after a 300 ms pause or on Enter, writing ?q= in place.
