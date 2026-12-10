import Link from "next/link";

import { mergeClasses } from "@/lib/styling/variants";

import type { TypeView } from "../lib/overview-view";

type TypeLinkProps = { row: TypeView; className?: string };

export function TypeLink({ row, className }: TypeLinkProps) {
  const look = mergeClasses("rounded-sm font-medium", className);
  if (!row.href) return <span className={look}>{row.name}</span>;
  return (
    <Link
      href={row.href}
      aria-label={row.linkName ?? undefined}
      className={mergeClasses(
        look,
        "text-primary-text focus-visible:focus-ring",
      )}
    >
      {row.name}
    </Link>
  );
}
// A type's word in F1's table (F1 §7): a link to F2 for that type and day, plain text at 0.
