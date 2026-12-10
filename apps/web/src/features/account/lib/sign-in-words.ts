import * as z from "@/lib/zod";

const word = z.string();

const signInSchema = z.object({
  title: word,
  line: word,
  email: word,
  emailPlaceholder: word,
  emailMissing: word,
  emailMalformed: word,
  password: word,
  passwordMissing: word,
  showPassword: word,
  hidePassword: word,
  forgotPassword: word,
  submit: word,
  signingIn: word,
  or: word,
  company: word,
  wrongCredentials: word,
  unavailable: word,
});

export type SignInWords = z.infer<typeof signInSchema>;

export function signInWords(auth: (key: string) => unknown): SignInWords {
  return signInSchema.parse(auth("signIn"));
}
// A1's words from the auth namespace (A1 §8), read once on the server and passed to the sign-in card.
