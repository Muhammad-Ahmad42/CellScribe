import type { ComponentProps, ReactNode, Ref } from "react";

import { chevronRightGlyph } from "@/components/ui/icons";
import { tv, type VariantProps } from "@/lib/styling/variants";

import { Icon } from "./icon";

const choiceRow = tv({
  base: "flex min-h-control-touch w-full items-center gap-menu-item-pad rounded-md border border-control-edge bg-control-fill px-3 py-1 text-start text-text no-underline transition-colors hover:bg-primary-soft focus-visible:focus-ring active:bg-primary-soft-strong",
  variants: {
    current: { true: "bg-primary-soft" },
  },
});

type ChoiceRowProps = Omit<ComponentProps<"a">, "title"> &
  Omit<VariantProps<typeof choiceRow>, "current"> & {
    title: string;
    titleRef?: Ref<HTMLSpanElement>;
    description?: string;
    mark?: ReactNode;
    pill?: ReactNode;
    current?: boolean;
  };

export function ChoiceRow({
  title,
  titleRef,
  description,
  mark,
  pill,
  current,
  className,
  ...rest
}: ChoiceRowProps) {
  return (
    <a
      aria-current={current ? "true" : undefined}
      className={choiceRow({ current, className })}
      {...rest}
    >
      {mark}
      <span className="flex min-w-0 flex-1 flex-col">
        <span ref={titleRef} className="truncate text-card-heading">
          {title}
        </span>
        {description ? (
          <span className="truncate text-secondary text-text-muted">
            {description}
          </span>
        ) : null}
      </span>
      {pill}
      <Icon glyph={chevronRightGlyph} className="text-text-muted" />
    </a>
  );
}
// The ChoiceRow (P57): a full-width link row naming one choice, with a start mark, two lines, an optional pill and a chevron.
