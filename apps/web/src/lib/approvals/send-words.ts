import * as z from "@/lib/zod";

const word = z.string();
const perType = z.object({ external_reply: word, compliance_pack: word });

export const sendWordsSchema = z.object({
  title: perType,
  warning: word,
  close: word,
  to: word,
  cc: word,
  subject: word,
  outside: word,
  people: z.object({ one: word, other: word }),
  message: word,
  messageArea: word,
  body: word,
  bodyFailed: word,
  attachments: word,
  file: word,
  size: z.object({
    kilobytes: word,
    megabytes: word,
    spokenKilobytes: word,
    spokenMegabytes: word,
  }),
  numberCheck: word,
  figures: word,
  back: word,
  cancel: word,
  approve: word,
  approveName: perType,
  loading: word,
  loadFirst: word,
  held: word,
  sending: perType,
  failed: perType,
  nothingSent: word,
  changed: perType,
  changedLine: word,
  readFailed: word,
  reference: word,
  retry: word,
  openFailed: word,
});

export type SendWords = z.infer<typeof sendWordsSchema>;
export type SendSubjectType = keyof SendWords["title"];

export type SendText = Omit<
  SendWords,
  "title" | "approveName" | "sending" | "failed" | "changed"
> & {
  title: string;
  approveName: string;
  sending: string;
  failed: string;
  changed: string;
  causes: Record<"timeout" | "network" | "server", string>;
  rateLimited: string;
};

type Shared = {
  causes: SendText["causes"];
  rateLimited: string;
  send: SendWords;
};

export function sendText(words: Shared, type: SendSubjectType): SendText {
  const { send, causes, rateLimited } = words;
  return {
    ...send,
    title: send.title[type],
    approveName: send.approveName[type],
    sending: send.sending[type],
    failed: send.failed[type],
    changed: send.changed[type],
    causes,
    rateLimited,
  };
}
// O6's words (O6 §8): the send namespace checked by Zod, and the text one subject type shows, with the shared causes of a failed write.
