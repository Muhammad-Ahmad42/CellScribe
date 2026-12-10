"use client";

import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { QuarantineWords } from "../lib/quarantine-words";
import { OverviewLink } from "./overview-link";

type QuarantineSettingsLinkProps = {
  workspaceId: string;
  words: QuarantineWords;
};

export function QuarantineSettingsLink(props: QuarantineSettingsLinkProps) {
  const { workspaceId, words } = props;
  const allowed = useCan("agent_settings.read");
  return (
    <OverviewLink
      href={hrefFor("settings.emailAgent", { workspaceId })}
      allowed={allowed}
    >
      {words.settings}
      <Icon glyph={chevronRightGlyph} />
    </OverviewLink>
  );
}
// "Open email agent settings" (F7 §4): a tertiary link to J10 with its chevron, shown with agent_settings.read.
