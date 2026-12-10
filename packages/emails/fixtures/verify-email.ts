import type { VerifyEmailProps } from "../emails/verify-email.tsx";

const base: VerifyEmailProps = {
  email: "sara.nasser@example.com",
  link: "https://app.cellscribe.example/verify-email?token=verify-valid",
  linkLifetime: 1440,
};

export const verifyEmailFixtures = {
  default: base,
  expiredLink: { ...base, link: "https://app.cellscribe.example/verify-email?token=verify-expired" },
} satisfies Record<string, VerifyEmailProps>;
// M2 verify email fixtures: the default link and the expired link that previews A3's cannot-use state.
