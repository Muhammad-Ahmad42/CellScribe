"use client";

import Link from "next/link";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";

import type { Primary } from "../lib/load-health-primary";

type DataHealthPrimaryProps = {
  primary: Primary;
  href: string | null;
  busy: boolean;
  onContinue: () => void;
};

export function DataHealthPrimary(props: DataHealthPrimaryProps) {
  const { primary, href, busy, onContinue } = props;
  if (primary.allowed && href) {
    return (
      <Button asChild kind="primary" className="max-tablet:w-full">
        <Link href={href}>{primary.label}</Link>
      </Button>
    );
  }
  return (
    <ActionButton
      kind="primary"
      className="max-tablet:w-full"
      allowed={primary.allowed}
      reason={primary.reason}
      loading={busy}
      onClick={onContinue}
    >
      {primary.label}
    </ActionButton>
  );
}
// E4's one primary (E4 §7): a link when it opens a page, "Continue to analysis" as a button that starts the run, disabled with its reason.
