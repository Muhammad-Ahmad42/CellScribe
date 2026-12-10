import * as z from "@/lib/zod";

const word = z.string().check(z.minLength(1));

const group = <K extends string>(keys: readonly K[]) =>
  z.object(
    Object.fromEntries(keys.map((key) => [key, word])) as Record<
      K,
      typeof word
    >,
  );

export const deploymentWordsSchema = z.object({
  title: word,
  line: word,
  loading: word,
  errorTitle: word,
  sectionError: word,
  install: group([
    "title",
    "version",
    "mode",
    "model",
    "runtime",
    "connected",
    "airGapped",
    "ollama",
    "vllm",
  ]),
  versions: group([
    "title",
    "caption",
    "version",
    "released",
    "status",
    "installed",
    "available",
    "releasedOn",
    "notGiven",
    "upToDate",
    "bundle",
    "bundleAirGapped",
    "checked",
    "notUsed",
  ]),
  support: group([
    "title",
    "errorReports",
    "kept",
    "vendor",
    "off",
    "bundleOnly",
    "link",
    "noMembership",
    "askAdmin",
  ]),
  stale: group(["lead", "body"]),
});

export type DeploymentWords = z.infer<typeof deploymentWordsSchema>;

const messagesSchema = z.object({
  admin: z.object({ deployment: deploymentWordsSchema }),
});

export function deploymentWords(messages: unknown): DeploymentWords {
  return messagesSchema.parse(messages).admin.deployment;
}
// The words of J17 (J17 §8), read from the admin.deployment namespace on the server and checked by Zod.
