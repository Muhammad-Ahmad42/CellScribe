import { getMessages } from "next-intl/server";

import * as z from "@/lib/zod";

import { type RejectWords, rejectWordsSchema } from "./reject-words";

const messagesSchema = z.object({ reject: rejectWordsSchema });

export async function readRejectWords(): Promise<RejectWords> {
  return messagesSchema.parse(await getMessages()).reject;
}
// Reads O7's words on the server, checked by Zod, for an opener's route to pass down; kept out of the client entry.
