import * as z from "@/lib/zod";

export const REPLY_TEXT_MISSING = "missing";
export const REPLY_TEXT_LONG = "tooLong";
export const REPLY_TEXT_MAX = 16000;

export const replyEditSchema = z.object({
  body: z
    .string()
    .check(
      z.trim(),
      z.minLength(1, REPLY_TEXT_MISSING),
      z.maxLength(REPLY_TEXT_MAX, REPLY_TEXT_LONG),
    ),
});

export const replyDraftSchema = z.object({
  text: z.string(),
  version: z.number(),
});

export type ReplyEdit = z.infer<typeof replyEditSchema>;
// The reply editor's form (F5 §4.3, §8): not empty and within the contract's 16,000 characters; and its draft, with its version.
