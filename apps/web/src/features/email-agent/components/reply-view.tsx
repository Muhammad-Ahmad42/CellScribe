"use client";

import { useRef } from "react";

import type { RejectWords } from "@/lib/approvals";
import { fillTemplate } from "@/lib/format";
import { useDocumentTitle } from "@/lib/frame";
import { useFlag, useMe } from "@/lib/session";

import { useFigureParam } from "../hooks/use-figure-param";
import { useReplyAnnouncements } from "../hooks/use-reply-announcements";
import { useReplyDecision } from "../hooks/use-reply-decision";
import { useReplyEditor } from "../hooks/use-reply-editor";
import { useReplyZone } from "../hooks/use-reply-zone";
import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";
import type { ReplyStore } from "../store/reply-store";
import { ReplyAside } from "./reply-aside";
import { ReplyHead } from "./reply-head";
import { ReplyMain } from "./reply-main";

export type ReplyViewProps = {
  reply: Reply;
  store: ReplyStore;
  workspaceId: string;
  words: ReplyWords;
  reject: RejectWords;
};

export function ReplyView(props: ReplyViewProps) {
  const { reply, store, workspaceId, words, reject } = props;
  const banner = useRef<HTMLDivElement>(null);
  const userId = useMe()?.user.id ?? null;
  const external = useFlag("external_sends");
  const { zone, now } = useReplyZone(workspaceId);
  const live = useReplyAnnouncements(store, userId, words.announce);
  const decision = useReplyDecision(store, reply, workspaceId, words, banner);
  const editor = useReplyEditor({
    store,
    reply,
    workspaceId,
    words,
    announce: live.announce,
  });
  const onFigure = useFigureParam();
  useDocumentTitle(fillTemplate(words.crumbs.document, { page: reply.title }));
  const shared = { reply, words, zone, now, onFigure };
  const person = { userId, workspaceId };
  return (
    <>
      <ReplyHead {...shared} {...person} bannerRef={banner} />
      <div className="flex flex-wrap items-start gap-page-region">
        <ReplyMain
          {...shared}
          userId={userId}
          reject={reject}
          decision={decision}
          editor={editor}
          onDecided={() => banner.current?.focus()}
        />
        <ReplyAside {...shared} external={external} />
      </div>
      <span role="status" className="sr-only">
        {live.message}
      </span>
    </>
  );
}
// F5 once the reply is read (F5 §4): the header and banner, the email and the draft, the aside, and one polite live region.
