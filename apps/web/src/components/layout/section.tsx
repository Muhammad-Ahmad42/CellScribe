import { useId, type HTMLAttributes, type ReactNode } from "react";

import { mergeClasses } from "@/lib/styling/variants";

type SectionProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  title: ReactNode;
  actions?: ReactNode;
};

export function Section({
  title,
  actions,
  className,
  children,
  ...rest
}: SectionProps) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className={mergeClasses("flex flex-col gap-3", className)}
      {...rest}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 ground-text">
        <h2 id={id} className="text-section-heading">
          {title}
        </h2>
        {actions}
      </div>
      {children}
    </section>
  );
}
// The page Section (05 §6.3): a labelled region with a 600 16/24 heading, optional actions at the end, and 12 before its content.
