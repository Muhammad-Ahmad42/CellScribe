import { type AppError, errorCause } from "@/lib/errors";
import { fillTemplate as fillWords } from "@/lib/format";
import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

export const accessStatesSchema = z.object({
  accessDenied: z.object({
    title: text,
    roleOne: text,
    roleMany: text,
    noRoles: text,
    admin: text,
    noAdmin: text,
    thisPage: text,
    switchWorkspace: text,
    roles: text,
    noMembership: z.object({
      title: text,
      description: text,
      admin: text,
      noAdmin: text,
    }),
    checking: text,
    errorTitle: text,
  }),
  notFound: z.object({
    title: text,
    description: text,
    address: text,
    home: text,
    chooseWorkspace: text,
  }),
  start: z.object({ opening: text, errorTitle: text }),
  cause: z.object({
    timeout: text,
    network: text,
    server: text,
    rateLimited: text,
  }),
  reference: text,
  retry: text,
  signOut: text,
});

type AccessStates = z.infer<typeof accessStatesSchema>;

export interface AccessWords {
  denied: AccessStates["accessDenied"];
  notFound: AccessStates["notFound"];
  start: AccessStates["start"];
  cause: AccessStates["cause"];
  reference: string;
  retry: string;
  signOut: string;
  documents: { accessDenied: string; pageNotFound: string };
}

export { fillWords };

export type PartErrorWords = Pick<AccessWords, "cause" | "reference" | "retry">;

export function causeLine(
  error: AppError | null,
  words: Pick<AccessWords, "cause">,
): string {
  if (error?.kind === "rate_limited") {
    const seconds = String(error.retryAfter ?? 0);
    return fillWords(words.cause.rateLimited, { seconds });
  }
  const cause = error ? errorCause(error) : null;
  if (cause === "timeout") return words.cause.timeout;
  if (cause === "network") return words.cause.network;
  return words.cause.server;
}

export function referenceLine(
  error: AppError | null,
  words: Pick<AccessWords, "reference">,
) {
  return error?.traceId
    ? fillWords(words.reference, { traceId: error.traceId })
    : undefined;
}
// The words of A8, A9 and the start page, passed from the server to client parts, and the shared error lines of 06 §9.
