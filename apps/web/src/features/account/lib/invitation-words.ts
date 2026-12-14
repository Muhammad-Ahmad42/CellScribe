import * as z from "@/lib/zod";

const word = z.string();
const problem = z.object({ title: word, line: word });

const invitationSchema = z.object({
  title: word,
  line: word,
  email: word,
  emailHelp: word,
  name: word,
  nameMissing: word,
  password: word,
  passwordMissing: word,
  create: word,
  creating: word,
  next: word,
  existing: word,
  signInToJoin: word,
  signedInAs: word,
  join: word,
  joining: word,
  organisationTitle: word,
  organisationJoin: word,
  organisationJoining: word,
  mismatch: word,
  signOutContinue: word,
  loading: word,
  unavailable: word,
  createFailed: word,
  joinFailed: word,
  signOutFailed: word,
  expired: problem,
  used: z.object({ title: word, line: word, action: word }),
  invalid: problem,
});

export type InvitationWords = z.infer<typeof invitationSchema>;

export function invitationWords(
  auth: (key: string) => unknown,
): InvitationWords {
  return invitationSchema.parse(auth("invitation"));
}
// A2's words from the auth namespace (A2 §8), read once on the server and passed to the invitation card.
