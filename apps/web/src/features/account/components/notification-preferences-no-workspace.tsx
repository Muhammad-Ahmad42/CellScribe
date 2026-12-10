"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { PreferencesWords } from "../lib/notification-preferences-words";

type NotificationPreferencesNoWorkspaceProps = {
  words: PreferencesWords["noWorkspace"];
  organisationId: string | null;
};

export function NotificationPreferencesNoWorkspace({
  words,
  organisationId,
}: NotificationPreferencesNoWorkspaceProps) {
  const scope = organisationId ? { organisationId } : undefined;
  const can = useCan("workspaces.manage", scope) && organisationId !== null;
  return (
    <Card padding="screen" className="flex flex-col items-start gap-2">
      <h2 className="font-semibold">{words.title}</h2>
      <p className="text-meta text-text-muted">{words.line}</p>
      {can ? (
        <Button size="sm" asChild>
          <Link
            href={hrefFor("onboarding.createWorkspace", { organisationId })}
          >
            {words.action}
          </Link>
        </Button>
      ) : (
        <p className="text-meta">{words.action}</p>
      )}
    </Card>
  );
}
// J2 with no workspace (J2 §8): why there is nothing to set, and "Create a workspace" as a link with the right, plain text without.
