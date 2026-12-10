"use client";

import { useCallback, useState } from "react";

export type OpenStateProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function useOpenState({
  open,
  defaultOpen = false,
  onOpenChange,
}: OpenStateProps) {
  const [own, setOwn] = useState(defaultOpen);
  const controlled = open !== undefined;
  const setOpen = useCallback(
    (next: boolean) => {
      if (!controlled) setOwn(next);
      onOpenChange?.(next);
    },
    [controlled, onOpenChange],
  );
  return [controlled ? open : own, setOpen] as const;
}
// Open state for an overlay, controlled by its opener or kept inside, so Motion can play the exit before it unmounts.
