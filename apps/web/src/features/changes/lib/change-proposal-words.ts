import * as z from "@/lib/zod";

type Keys<S extends string> = S extends `${infer Head} ${infer Tail}`
  ? Head | Keys<Tail>
  : S;

const word = z.string().check(z.minLength(1));

function strings<const S extends string>(keys: S) {
  const names = keys.split(" ") as Keys<S>[];
  return z.object(
    Object.fromEntries(names.map((key) => [key, word])) as Record<
      Keys<S>,
      typeof word
    >,
  );
}

export const proposalWordsSchema = z.object({
  ...strings(
    "documentTitle crumbs advisor approvals current meta liveApproved liveRejected loading error",
  ).shape,
  pills: strings("forYou waiting approved rejected expired"),
  change: strings(
    "title cells cell more window windowValue dayRange noWindow caption parameter now proposed",
  ),
  rollback: strings("title caption parameter backTo when"),
  guardrails: strings(
    "title kpi limit now holds at_risk unknown dash none noneLine",
  ),
  decision: strings(
    "title waitingTitle writtenBy at who waitingLine since expires nothingLead nothing approve reject",
  ),
  banners: strings(
    "approvedLead approved rejectedLead rejected reason expiredLead expired partialLead partial conflict",
  ),
  toasts: strings(
    "approved rejected approveFailed rejectFailed rateLimited retry",
  ),
});

export type ProposalWords = z.infer<typeof proposalWordsSchema>;

const messagesSchema = z.object({
  changes: z.object({ "change-proposal": proposalWordsSchema }),
});

export function proposalWords(messages: unknown): ProposalWords {
  return messagesSchema.parse(messages).changes["change-proposal"];
}
// D14's words (D14 §8, §12), read from the changes.change-proposal namespace on the server and checked by Zod.
