import type { HTMLAttributes, ReactNode } from "react";

import type { Glyph } from "@/components/ui/icons";
import { IconTile } from "@/components/ui/icon-tile";
import { mergeClasses } from "@/lib/styling/variants";

type EmptyPageProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  icon: Glyph;
  title: string;
  description: string;
  headingLevel?: "h1" | "h2" | "h3";
  note?: string;
  children?: ReactNode;
};

export function EmptyPage({
  icon,
  title,
  description,
  headingLevel: Heading = "h2",
  note,
  className,
  children,
  ...rest
}: EmptyPageProps) {
  return (
    <div
      className={mergeClasses(
        "flex w-full flex-col items-center gap-sign-in-card-gap text-center",
        className,
      )}
      {...rest}
    >
      <IconTile icon={icon} className="rounded-full" />
      <div className="flex flex-col gap-1">
        <Heading className="text-page-title outline-none">{title}</Heading>
        <p className="text-body text-text-muted">{description}</p>
        {note ? <p className="text-body text-text-muted">{note}</p> : null}
      </div>
      {children ? (
        <div className="flex w-full flex-col gap-2">{children}</div>
      ) : null}
    </div>
  );
}
// The full-page empty state (05 §11, P12): an icon in a tinted circle, a title, one line on why, and the actions that fill it.
