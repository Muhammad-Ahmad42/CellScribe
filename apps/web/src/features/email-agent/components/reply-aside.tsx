"use client";

import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";
import { FigureSourcesCard } from "./figure-sources-card";
import { RecipientsCard } from "./recipients-card";
import { ReleaseTimelineCard } from "./release-timeline-card";

type ReplyAsideProps = {
  reply: Reply;
  words: ReplyWords;
  zone: string;
  now: number;
  external: boolean;
  onFigure: (factId: string, trigger: HTMLElement) => void;
};

export function ReplyAside({
  reply,
  words,
  zone,
  now,
  external,
  onFigure,
}: ReplyAsideProps) {
  return (
    <aside className="flex min-w-0 grow basis-review-side flex-col gap-4 wide:max-w-review-side-wide">
      <RecipientsCard
        recipients={reply.recipients}
        words={words.recipients}
        externalShown={external}
      />
      <ReleaseTimelineCard reply={reply} words={words} zone={zone} now={now} />
      {reply.figures.length ? (
        <FigureSourcesCard
          figures={reply.figures}
          words={words.figures}
          onSource={onFigure}
        />
      ) : null}
    </aside>
  );
}
// F5's aside (F5 §4.1): the recipients, the release timeline and the figures with their sources, in that order.
