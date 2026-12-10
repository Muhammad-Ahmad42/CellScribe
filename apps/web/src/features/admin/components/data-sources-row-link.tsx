import Link from "next/link";

import { Button } from "@/components/ui/button";

type DataSourcesRowLinkProps = { href: string; label: string };

export function DataSourcesRowLink({ href, label }: DataSourcesRowLinkProps) {
  return (
    <Button asChild kind="tertiary" size="sm" className="-me-3">
      <Link href={href}>{label}</Link>
    </Button>
  );
}
// A small tertiary link inside a source's row (J7 §7), such as "Open data health" or "Open file formats and mapping".
