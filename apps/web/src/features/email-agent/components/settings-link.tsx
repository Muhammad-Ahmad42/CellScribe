import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph } from "@/components/ui/icons";
import { Gate } from "@/lib/permissions";
import type { CapabilityRule } from "@/lib/session";

type SettingsLinkProps = {
  href: string;
  label: string;
  capability: CapabilityRule;
  size?: "sm" | "md";
};

export function SettingsLink({
  href,
  label,
  capability,
  size,
}: SettingsLinkProps) {
  return (
    <Gate capability={capability}>
      <Button asChild kind="tertiary" size={size} className="self-start">
        <Link href={href}>
          {label}
          <Icon glyph={chevronRightGlyph} />
        </Link>
      </Button>
    </Gate>
  );
}
// A tertiary link out of J10 with chevron-right (J10 §7): the audit log, quarantine or recipient lists, hidden without its capability.
