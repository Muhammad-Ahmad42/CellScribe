"use client";

import type { RefObject } from "react";

import { bannerOf } from "../lib/reply-banner";
import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";
import { PartialBanner } from "./partial-banner";
import { ReleaseBanner } from "./release-banner";
import { ReplyHeader } from "./reply-header";

type ReplyHeadProps = {
  reply: Reply;
  words: ReplyWords;
  workspaceId: string;
  userId: string | null;
  zone: string;
  bannerRef: RefObject<HTMLDivElement | null>;
};

export function ReplyHead(props: ReplyHeadProps) {
  const { reply, words, workspaceId, userId, zone, bannerRef } = props;
  const form = bannerOf(reply, userId, words.banner);
  return (
    <>
      <ReplyHeader reply={reply} words={words} workspaceId={workspaceId} />
      {form ? (
        <ReleaseBanner
          ref={bannerRef}
          form={form}
          words={words}
          zone={zone}
          workspaceId={workspaceId}
        />
      ) : null}
      {reply.partial ? (
        <PartialBanner
          partial={reply.partial}
          words={words.partial}
          workspaceId={workspaceId}
        />
      ) : null}
    </>
  );
}
// F5's head (F5 §4.1, §8): the header, the release banner in its form, and the partial-data banner when a file is missing.
