"use client";

import { displayName, fillTemplate } from "@/lib/format";

import { heldTimeText } from "../lib/held-time";
import type { QuarantineWords } from "../lib/quarantine-words";
import type { QuarantinedEmail } from "../schemas/quarantine-schema";
import type { HeldWrite } from "../store/quarantine-actions";
import { HeldActions } from "./held-actions";
import { HeldAttachments } from "./held-attachments";
import { HeldBanners } from "./held-banners";
import { HeldChecks } from "./held-checks";
import { HeldMessage } from "./held-message";
import { HeldSender } from "./held-sender";

type HeldDetailProps = {
  email: QuarantinedEmail;
  words: QuarantineWords;
  zone: string;
  now: number;
  allowedAt: string | undefined;
  pending: HeldWrite | null;
  onAct: (action: HeldWrite) => void;
};

export function HeldDetail(props: HeldDetailProps) {
  const { email, words, zone, now, allowedAt, pending, onAct } = props;
  const subject = email.subject ? displayName(email.subject) : words.noSubject;
  const since = allowedAt
    ? fillTemplate(words.panel.allowedSince, {
        time: heldTimeText(allowedAt, zone, now, words.panel).shown,
      })
    : null;
  return (
    <>
      <HeldSender {...{ email, words, zone, now }} />
      <div className="flex flex-col gap-1">
        <h3 className="text-email-subject wrap-anywhere">
          <bdi>{subject}</bdi>
        </h3>
        <p className="text-secondary text-text-muted">
          {words.heldAt[email.held_at]}
        </p>
      </div>
      <HeldBanners email={email} words={words} />
      <HeldChecks email={email} words={words} />
      {since ? <p className="text-meta text-text-muted">{since}</p> : null}
      <HeldAttachments files={email.attachments} words={words} />
      <HeldMessage text={email.body_text} words={words} />
      <HeldActions
        {...{ email, words, pending, onAct }}
        address={displayName(email.from.address)}
      />
    </>
  );
}
// The selected email in the panel (F7 §4.2): sender, subject and held-at line, banners, checks, files, the text, and the actions.
