import type { EmailListItem, EmailStateDetail } from "../schemas/emails-schema";

import { maskedSubject } from "./held-subject";

type Sender = EmailListItem["sender"];

export const NO_DETAIL: EmailStateDetail = {
  code: null,
  step: null,
  hold_reason: null,
  at: null,
  approver_label: null,
  waiting_since: null,
  waiting_for_you: false,
  released_by_name: null,
};

export const from = (name: string | null, address: string): Sender => ({
  name,
  address,
});

type Row = Omit<EmailListItem, "state_detail" | "thread_id"> & {
  detail?: Partial<EmailStateDetail>;
  thread: string;
};

export function email(row: Row): EmailListItem {
  const { detail, thread, ...rest } = row;
  return {
    ...rest,
    subject: detail?.hold_reason ? maskedSubject(rest.subject) : rest.subject,
    thread_id: thread,
    state_detail: { ...NO_DETAIL, ...detail },
  };
}

export const high = (pct: number) => ({ word: "High", pct });
export const low = (pct: number) => ({ word: "Low", pct });
// Mock only: builders for the emails fixtures, a row with its state detail filled in and the confidence words.
