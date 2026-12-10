import Link from "next/link";

import { mergeClasses } from "@/lib/styling/variants";

import type { TypeRow } from "../lib/operations-emails";

type OperationsTypeLinkProps = { row: TypeRow; className?: string };

export function OperationsTypeLink({
  row,
  className,
}: OperationsTypeLinkProps) {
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
// A type's word in H3's table (H3 §7): a link to F2 for that type, plain text at 0 or without the capability.
