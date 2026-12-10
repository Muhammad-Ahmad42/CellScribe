import { useId, type ReactNode, type TableHTMLAttributes } from "react";

import { cardStyles } from "@/components/ui/card";
import { mergeClasses, tv, type VariantProps } from "@/lib/styling/variants";

import { TableScroller } from "./table-scroller";

const tableStyles = tv({
  base: "group/table w-full border-separate border-spacing-0 text-body",
  variants: {
    minWidth: {
      "card-table": "min-w-card-table",
      "issues-table": "min-w-issues-table",
      "signature-table": "min-w-signature-table",
      "approval-table": "min-w-approval-table",
    },
    fixed: { true: "table-fixed" },
  },
});

type TableVariants = VariantProps<typeof tableStyles>;

type TableProps = Omit<
  TableHTMLAttributes<HTMLTableElement>,
  "className" | "frame"
> & {
  head: ReactNode;
  caption?: ReactNode;
  density?: "comfortable" | "compact";
  framed?: boolean;
  scroll?: boolean;
  stickyHead?: boolean;
  minWidth?: TableVariants["minWidth"];
  fixed?: boolean;
  scroller?: "frame" | "inner";
  className?: string;
};

const LOOK = {
  clipped: "overflow-hidden",
  inner: "overflow-hidden has-focus-visible:focus-ring",
  frame:
    "overflow-x-auto focus-visible:focus-ring focus-visible:-outline-offset-(--focus-ring-width)",
};

const TALL = "tablet:max-h-list-view scroll-pt-12";

function frameClass(
  look: keyof typeof LOOK,
  {
    framed,
    stickyHead,
    className,
  }: Pick<TableProps, "framed" | "stickyHead" | "className">,
) {
  const tall = stickyHead && look === "frame" && TALL;
  const classes = mergeClasses("min-w-0", LOOK[look], tall, className);
  return framed ? cardStyles({ padding: "none", className: classes }) : classes;
}

export function Table({
  head,
  caption,
  density = "comfortable",
  framed = true,
  scroll = true,
  stickyHead,
  minWidth,
  fixed,
  scroller = "frame",
  className,
  children,
  ...rest
}: TableProps) {
  const captionId = useId();
  const labelledBy =
    rest["aria-labelledby"] ?? (caption ? captionId : undefined);
  const names = { label: rest["aria-label"], labelledBy };
  const look = scroll ? scroller : "clipped";
  const frame = frameClass(look, { framed, stickyHead, className });
  const table = (
    <table
      data-density={density}
      data-sticky={stickyHead || undefined}
      className={tableStyles({ minWidth, fixed })}
      {...rest}
    >
      {caption ? (
        <caption id={captionId} className="sr-only">
          {caption}
        </caption>
      ) : null}
      <thead>
        <tr>{head}</tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  );
  if (look === "clipped") return <div className={frame}>{table}</div>;
  if (look === "frame") {
    return (
      <TableScroller {...names} className={frame}>
        {table}
      </TableScroller>
    );
  }
  return (
    <div className={frame}>
      <TableScroller
        {...names}
        className={mergeClasses("outline-none", stickyHead && TALL)}
      >
        {table}
      </TableScroller>
    </div>
  );
}
// The Table (cs-tablewrap, cs-table): a frame that scrolls sideways, and within its own height when the header is sticky.
