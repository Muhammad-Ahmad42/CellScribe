import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph } from "@/components/ui/icons";
import { TOUCH_AREA } from "@/components/ui/touch-target";
import { mergeClasses } from "@/lib/styling/variants";

import { personName } from "../lib/team-workload-text";
import type { TeamWorkloadWords } from "../lib/team-workload-words";
import type { WorkloadRow } from "../schemas/team-workload-schema";

type PersonButtonProps = {
  row: WorkloadRow;
  words: TeamWorkloadWords;
  open: boolean;
  panelId: string;
  onToggle: () => void;
  className?: string;
};

export function TeamWorkloadPersonButton({
  row,
  words,
  open,
  panelId,
  onToggle,
  className,
}: PersonButtonProps) {
  const name = personName(row, words);
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={open ? panelId : undefined}
      onClick={onToggle}
      className={mergeClasses(
        TOUCH_AREA,
        "inline-flex max-w-full items-center gap-1 rounded-sm text-start font-medium focus-visible:focus-ring",
        className,
      )}
    >
      <Icon
        glyph={chevronRightGlyph}
        size="sm"
        className={mergeClasses(
          "transition-transform",
          open ? "rotate-90" : "rtl:-scale-x-100",
        )}
      />
      <span className="truncate">{name}</span>
    </button>
  );
}
// A person's name as the button that opens their queue (H2 §7): the chevron turns, aria-expanded and aria-controls follow the panel.
