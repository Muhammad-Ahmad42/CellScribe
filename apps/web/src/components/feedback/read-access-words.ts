import { getMessages, getTranslations } from "next-intl/server";

import * as z from "@/lib/zod";

import { type AccessWords, accessStatesSchema } from "./access-words";

const messagesSchema = z.object({ states: accessStatesSchema });

export async function readAccessWords(): Promise<AccessWords> {
  const { states } = messagesSchema.parse(await getMessages());
  const shell = await getTranslations("shell");
  const document = (key: string) =>
    shell("titles.document", { page: shell(key) });
  return {
    denied: states.accessDenied,
    notFound: states.notFound,
    start: states.start,
    cause: states.cause,
    reference: states.reference,
    retry: states.retry,
    signOut: states.signOut,
    documents: {
      accessDenied: document("titles.accessDenied"),
      pageNotFound: document("titles.pageNotFound"),
    },
  };
}
// Reads the words of A8, A9 and the start page on the server, checked by Zod, with their document titles.
