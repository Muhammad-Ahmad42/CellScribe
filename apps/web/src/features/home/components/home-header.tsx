"use client";

import type { ReactNode } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Icon } from "@/components/ui/icon";
import { calendarGlyph } from "@/components/ui/icons";
import { now } from "@/lib/clock";
import { useMe, useWorkspace } from "@/lib/session";

import { greetingParts } from "../lib/greeting";
import type { HomeWords } from "../lib/home-words";

type HomeHeaderProps = {
  workspaceId: string;
  words: HomeWords;
  line: ReactNode;
  actions: ReactNode;
};

const FALLBACK_ZONE = "UTC";
const PHONE_ACTIONS = "max-tablet:[&>div:last-child]:w-full";

export function HomeHeader({
  workspaceId,
  words,
  line,
  actions,
}: HomeHeaderProps) {
  const me = useMe();
  const zone = useWorkspace(workspaceId)?.time_zone ?? FALLBACK_ZONE;
  const clock = { zone, now: now() };
  const { before, name, after } = greetingParts(
    me?.user.display_name,
    clock,
    words.greeting,
  );
  const title = (
    <>
      {before}
      {name}
      {after}
    </>
  );
  const dated = (
    <span className="inline-flex items-center gap-2">
      <Icon glyph={calendarGlyph} />
      <span>{line}</span>
    </span>
  );
  return (
    <PageHeader
      title={title}
      titleSize="greeting"
      description={dated}
      actions={actions}
      className={PHONE_ACTIONS}
    />
  );
}
// D1's header (D1 §4.1, P243): the greeting with the first name in emerald, the dated line, and the two actions that wrap on phones.
