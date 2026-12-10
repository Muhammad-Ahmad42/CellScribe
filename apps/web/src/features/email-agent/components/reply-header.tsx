"use client";

import Link from "next/link";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import { useReplyCrumbs } from "../hooks/use-reply-crumbs";
import { KIND_ICONS } from "../lib/reply-kinds";
import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";

type ReplyHeaderProps = {
  reply: Reply;
  words: ReplyWords;
  workspaceId: string;
};

export function ReplyHeader({ reply, words, workspaceId }: ReplyHeaderProps) {
  const crumbs = useReplyCrumbs(words.crumbs, reply.thread_label);
  const canRun = useCan("agent_runs.read");
  const meta = fillTemplate(words.header.meta, {
    type: words.emailTypes[reply.email_type],
    pct: String(reply.type_confidence_pct),
  });
  const run = canRun ? (
    <Button asChild kind="tertiary">
      <Link
        href={hrefFor("emailAgent.emailRun", {
          workspaceId,
          emailId: reply.email_id,
        })}
      >
        {words.header.openRun}
        <Icon glyph={chevronRightGlyph} />
      </Link>
    </Button>
  ) : (
    <ActionButton
      allowed={false}
      reason={words.header.noRun}
      kind="tertiary"
      trailingIcon={chevronRightGlyph}
    >
      {words.header.openRun}
    </ActionButton>
  );
  return (
    <PageHeader
      title={reply.title}
      crumbs={
        <Breadcrumbs label={words.crumbs.label} items={crumbs} link={Link} />
      }
      marks={
        <Pill tone="outline" icon={KIND_ICONS[reply.kind]}>
          {words.kinds[reply.kind]}
        </Pill>
      }
      description={meta}
      actions={run}
    />
  );
}
// F5's header (F5 §4.1): the crumbs, the reply's title, its kind pill and type confidence, and "Open the email run".
