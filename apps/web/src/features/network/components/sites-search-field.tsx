"use client";

import { useEffect, useState } from "react";

import { Field } from "@/components/ui/field";
import { searchGlyph } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";

import type { SitesWords } from "../lib/sites-words";

const SEARCH_WAIT_MS = 300;

type SitesSearchFieldProps = {
  words: SitesWords;
  value: string | null;
  onSearch: (value: string) => void;
};

export function SitesSearchField({
  words,
  value,
  onSearch,
}: SitesSearchFieldProps) {
  const [text, setText] = useState(value ?? "");
  const [shown, setShown] = useState(value);
  if (shown !== value) {
    setShown(value);
    if ((value ?? "") !== text.trim()) setText(value ?? "");
  }
  useEffect(() => {
    if (text.trim() === (value ?? "")) return;
    const timer = setTimeout(() => onSearch(text), SEARCH_WAIT_MS);
    return () => clearTimeout(timer);
  }, [text, value, onSearch]);
  return (
    <Field
      label={words.search.label}
      className="min-w-0 grow max-tablet:basis-full"
    >
      {(control) => (
        <Input
          {...control}
          type="search"
          icon={searchGlyph}
          value={text}
          placeholder={words.search.placeholder}
          onChange={(event) => setText(event.target.value)}
        />
      )}
    </Field>
  );
}
// J9's search field (J9 §4.5, §7): typed text kept, sent to ?q= after a short pause, and reset when the address clears it.
