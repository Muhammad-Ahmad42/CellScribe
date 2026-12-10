"use client";

import Link from "next/link";

import { displayName, fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { RecipientListWords } from "../lib/recipient-list-words";
import type { ListUse } from "../schemas/recipient-list-admin-schema";

type RecipientListUsedByProps = {
  workspaceId: string;
  uses: ListUse[];
  words: RecipientListWords["drawer"];
};

function hrefOf(workspaceId: string, use: ListUse): string {
  if (use.kind === "daily_reply") {
    return hrefFor("settings.emailAgent", { workspaceId });
  }
  const tab = use.kind === "schedule" ? "schedules" : "alert-rules";
  return hrefFor("settings.schedules", { workspaceId }, { tab });
}

export function RecipientListUsedBy({
  workspaceId,
  uses,
  words,
}: RecipientListUsedByProps) {
  const canSchedules = useCan("schedules.read");
  const canAgent = useCan("agent_settings.read");
  const can = (use: ListUse) =>
    use.kind === "daily_reply" ? canAgent : canSchedules;
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-label tracking-label text-text-muted">
        {words.usedBy}
      </h3>
      {uses.length === 0 ? (
        <p className="text-secondary text-text-muted">{words.nothingUses}</p>
      ) : (
        <ul className="flex flex-col gap-1 text-secondary">
          {uses.map((use) => (
            <li
              key={`${use.kind}:${use.id ?? use.label}`}
              className="wrap-anywhere"
            >
              {can(use) ? (
                <Link
                  href={hrefOf(workspaceId, use)}
                  className="text-primary-text underline focus-visible:focus-ring"
                >
                  {displayName(use.label)}
                </Link>
              ) : (
                <span>{displayName(use.label)}</span>
              )}
              <span className="text-text-muted">
                {fillTemplate(words.kindLine, { kind: words[use.kind] })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
// What sends to the list (J11 §4 item 6): one link per schedule, alert rule or the daily reply, plain text without the capability.
