"use client";

import type { RefObject } from "react";

import { analysisLink } from "../lib/run-analysis";
import { runBanner } from "../lib/run-banner";
import { decidedByYou } from "../lib/run-release";
import type { RunWords } from "../lib/run-words";
import type { AgentRun } from "../schemas/agent-run-schema";
import type { Email } from "../schemas/email-schema";
import { EmailRunBanner } from "./email-run-banner";
import { EmailRunHeader } from "./email-run-header";
import { PartialBanner } from "./partial-banner";
import type { ReplyWords } from "../lib/reply-words";

type EmailRunHeadProps = {
  email: Email;
  run: AgentRun;
  words: RunWords;
  replyWords: ReplyWords;
  workspaceId: string;
  userId: string | null;
  zone: string;
  bannerRef: RefObject<HTMLDivElement | null>;
  rerunning: boolean;
  onRerun: () => void;
};

export function EmailRunHead(props: EmailRunHeadProps) {
  const { email, run, words, replyWords, workspaceId, userId, zone } = props;
  const { bannerRef, rerunning, onRerun } = props;
  const link = analysisLink(run, workspaceId, words);
  const form = runBanner(
    run,
    words,
    decidedByYou(run, userId),
    link?.label ?? "",
  );
  const partial =
    run.partial && run.analysis_run
      ? { ...run.partial, day: run.analysis_run.day }
      : null;
  return (
    <>
      <EmailRunHeader
        email={email}
        run={run}
        words={words}
        needsRoles={replyWords.actions.needsRoles}
        workspaceId={workspaceId}
        zone={zone}
        rerunning={rerunning}
        onRerun={onRerun}
      />
      {form ? (
        <EmailRunBanner
          ref={bannerRef}
          form={form}
          words={words}
          zone={zone}
          workspaceId={workspaceId}
          analysisHref={link?.href ?? null}
        />
      ) : null}
      {partial ? (
        <PartialBanner
          partial={partial}
          words={replyWords.partial}
          workspaceId={workspaceId}
        />
      ) : null}
    </>
  );
}
// F3's head once its run is read (F3 §4.1, §8): the header, the outcome banner in its form, and the partial-data banner.
