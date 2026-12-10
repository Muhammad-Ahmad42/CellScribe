import * as z from "@/lib/zod";

const word = z.string();

const userMenuSchema = z.object({
  trigger: word,
  menuLabel: word,
  headLine: word,
  organisationAdmin: word,
  profile: word,
  preferences: word,
  theme: word,
  light: word,
  dark: word,
  solid: word,
  signOut: word,
  signingOut: word,
  signOutFailed: word,
});

export type UserMenuWords = z.infer<typeof userMenuSchema> & { retry: string };

export function userMenuWords(
  account: (key: string) => unknown,
  states: (key: string) => unknown,
): UserMenuWords {
  return {
    ...userMenuSchema.parse(account("userMenu")),
    retry: word.parse(states("retry")),
  };
}

export function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toLocaleUpperCase())
    .join("");
}
// O2's words from the account namespace and the shared Retry, and the avatar's initials: the first letters of the first two words.
