"use client";

import { useEffect, useState } from "react";

export const SEARCH_WAIT_MS = 300;

export function useCellSearch(find: string, commit: (text: string) => void) {
  const [text, setText] = useState(find);
  const [held, setHeld] = useState(find);
  if (find !== held) {
    setHeld(find);
    setText(find);
  }
  useEffect(() => {
    if (text.trim() === find) return;
    const timer = setTimeout(() => commit(text), SEARCH_WAIT_MS);
    return () => clearTimeout(timer);
  }, [text, find, commit]);
  return {
    text,
    change: setText,
    clear() {
      setText("");
      commit("");
    },
  };
}
// E4's cell search box: what is typed shows at once and is written to the address after a short pause, so each key does not read the cells.
