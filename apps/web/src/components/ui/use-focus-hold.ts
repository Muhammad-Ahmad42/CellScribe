"use client";

import {
  type FocusEvent,
  type KeyboardEvent,
  useCallback,
  useRef,
  useState,
} from "react";

type Handlers = {
  onFocus?: (event: FocusEvent<HTMLButtonElement>) => void;
  onBlur?: (event: FocusEvent<HTMLButtonElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLButtonElement>) => void;
};

export function useFocusHold({ onFocus, onBlur, onKeyDown }: Handlers) {
  const [held, setHeld] = useState(false);
  const focused = useRef(false);
  const onOpenChange = useCallback((open: boolean) => {
    if (!open && focused.current) setHeld(true);
  }, []);
  const handlers = {
    onFocus: (event: FocusEvent<HTMLButtonElement>) => {
      onFocus?.(event);
      focused.current = event.currentTarget.matches(":focus-visible");
    },
    onBlur: (event: FocusEvent<HTMLButtonElement>) => {
      onBlur?.(event);
      focused.current = false;
      setHeld(false);
    },
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
      onKeyDown?.(event);
      if (event.key === "Escape") setHeld(false);
    },
  };
  return { handlers, tip: { open: held || undefined, onOpenChange } };
}
// Reopens a control's tooltip that closes under the keyboard focus, as the scroll that focus causes does, until Escape or blur.
