"use client";

import { useEffect, useRef, useState } from "react";

import { Field } from "@/components/ui/field";
import { searchGlyph } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";

const PAUSE_MS = 300;

type KnowledgeSearchFieldProps = {
  value: string;
  label: string;
  placeholder: string;
  onSearch: (text: string) => void;
};

export function KnowledgeSearchField(props: KnowledgeSearchFieldProps) {
  const { value, label, placeholder, onSearch } = props;
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  if (value !== seen) {
    setSeen(value);
    setText(value);
  }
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
    <Field
      label={label}
      className="w-full tablet:max-w-(--container-stat-grid)"
    >
      {(control) => (
        <Input
          {...control}
          type="search"
          icon={searchGlyph}
          placeholder={placeholder}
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
      )}
    </Field>
  );
}
// D12's search field (D12 §7): typing searches after a 300 ms pause or on Enter, writing ?q= in place.
