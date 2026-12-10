import type { KeyboardEvent } from "react";

import { wakeMotion } from "@/lib/motion/motion-gate";

export function armTrigger(arm: () => void) {
  const go = () => {
    wakeMotion();
    arm();
  };
  return {
    "aria-expanded": false,
    onClick: go,
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (event.key !== "ArrowDown") return;
      event.preventDefault();
      go();
    },
  } as const;
}
// A plain trigger's opening (P147): a press, Enter, Space or Down arrow loads its overlay and opens it, closed until then.
