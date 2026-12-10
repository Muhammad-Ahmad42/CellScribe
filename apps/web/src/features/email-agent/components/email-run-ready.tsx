"use client";

import { useRef } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import type { RejectWords } from "@/lib/approvals";
import { fillTemplate } from "@/lib/format";
import { useDocumentTitle } from "@/lib/frame";
import { useFlag, useMe } from "@/lib/session";

import { useFigureParam } from "../hooks/use-figure-param";
import { usePausedAt } from "../hooks/use-live-pause";
import { useReplyZone } from "../hooks/use-reply-zone";
import { useRunAnnouncements } from "../hooks/use-run-announcements";
import { useRunDecision } from "../hooks/use-run-decision";
import { useRunRerun } from "../hooks/use-run-rerun";
import type { ReplyWords } from "../lib/reply-words";
import type { RunWords } from "../lib/run-words";
import type { AgentRun } from "../schemas/agent-run-schema";
import type { Email } from "../schemas/email-schema";
import type { AgentRunStore } from "../store/agent-run-store";
import { EmailRunAside } from "./email-run-aside";
import { EmailRunHead } from "./email-run-head";
import { EmailRunLayout } from "./email-run-layout";
import { EmailRunMain } from "./email-run-main";

export type EmailRunReadyProps = {
  email: Email;
  run: AgentRun;
  store: AgentRunStore;
  workspaceId: string;
  words: RunWords;
  replyWords: ReplyWords;
  access: AccessWords;
  reject: RejectWords;
};

export function EmailRunReady(props: EmailRunReadyProps) {
  const { email, run, store, workspaceId, words, replyWords } = props;
  const banner = useRef<HTMLDivElement>(null);
  const stepsHeading = useRef<HTMLHeadingElement>(null);
  const userId = useMe()?.user.id ?? null;
  const { zone, now } = useReplyZone(workspaceId);
  const decision = useRunDecision(store, run, workspaceId, replyWords, banner);
  const again = useRunRerun(
    store,
    workspaceId,
    words,
    replyWords,
    stepsHeading,
  );
  const message = useRunAnnouncements(store, userId, words);
  const onFigure = useFigureParam();
  const paused = usePausedAt();
  const external = useFlag("external_sends");
  useDocumentTitle(
    fillTemplate(words.crumbs.document, { page: email.subject }),
  );
  const shared = { email, run, words, workspaceId, zone, now, userId };
  const head = (
    <EmailRunHead
      {...shared}
      replyWords={replyWords}
      bannerRef={banner}
      rerunning={again.rerunning}
      onRerun={again.rerun}
    />
  );
  const main = (
    <EmailRunMain
      {...shared}
      replyWords={replyWords}
      reject={props.reject}
      decision={decision}
      externalShown={external}
      onFigure={onFigure}
      onRejected={() => banner.current?.focus()}
    />
  );
  const aside = (
    <EmailRunAside
      {...shared}
      access={props.access}
      pausedAt={paused}
      focusRef={stepsHeading}
      onRefresh={() => void store.getState().refresh()}
    />
  );
  return (
    <EmailRunLayout head={head} main={main} aside={aside} status={message} />
  );
}
// F3 once its email and run are read (F3 §4): the head, the two columns, the decision, the run again and one polite live region.
