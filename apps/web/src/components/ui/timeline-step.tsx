import type { HTMLAttributes, ReactNode } from "react";

import {
  checkGlyph,
  circleXGlyph,
  clockGlyph,
  type Glyph,
  xGlyph,
} from "@/components/ui/icons";
import { tv, type VariantProps } from "@/lib/styling/variants";

import { Icon } from "./icon";
import { VisuallyHidden } from "./visually-hidden";

const step = tv({
  slots: {
    root: "grid grid-cols-[var(--spacing-timeline-dot)_1fr] gap-timeline-step text-secondary",
    dot: "grid size-timeline-dot place-items-center rounded-full",
  },
  variants: {
    state: {
      done: { dot: "bg-success-soft text-success" },
      current: { dot: "bg-primary-soft text-primary-text" },
      waiting: { dot: "text-text-muted shadow-(--shadow-timeline-todo)" },
      failed: { dot: "bg-critical-soft text-critical" },
      stopped: { dot: "bg-surface-3 text-text-muted" },
    },
  },
  defaultVariants: { state: "waiting" },
});

const glyphs: Record<NonNullable<VariantProps<typeof step>["state"]>, Glyph> = {
  done: checkGlyph,
  current: clockGlyph,
  waiting: clockGlyph,
  failed: circleXGlyph,
  stopped: xGlyph,
};

type TimelineStepProps = Omit<HTMLAttributes<HTMLLIElement>, "title"> &
  VariantProps<typeof step> & {
    stateLabel: string;
    icon?: Glyph | null;
    children: ReactNode;
  };

export function TimelineStep({
  state = "waiting",
  stateLabel,
  icon,
  className,
  children,
  ...rest
}: TimelineStepProps) {
  const styles = step({ state });
  const key = state ?? "waiting";
  return (
    <li
      aria-current={key === "current" ? "step" : undefined}
      className={styles.root({ className })}
      {...rest}
    >
      <span className={styles.dot()}>
        {icon === null ? (
          <VisuallyHidden>{stateLabel}</VisuallyHidden>
        ) : (
          <Icon glyph={icon ?? glyphs[key]} size="sm" label={stateLabel} />
        )}
      </span>
      <div className="min-w-0">{children}</div>
    </li>
  );
}
// The TimelineStep (step, step-dot): one release step by state, an icon and a word; icon null leaves the bare dot of a step to do.
