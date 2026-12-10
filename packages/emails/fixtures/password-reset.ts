import type { PasswordResetEmailProps } from "../emails/password-reset.tsx";

const base: PasswordResetEmailProps = {
  email: "muhammad.aziz@example.com",
  link: "https://app.cellscribe.example/reset-password/reset-valid",
  linkLifetime: 60,
};

export const passwordResetFixtures = {
  default: base,
  expiredLink: { ...base, link: "https://app.cellscribe.example/reset-password/reset-expired" },
} satisfies Record<string, PasswordResetEmailProps>;
// M3 password reset fixtures: the default link and the expired link that previews A5's expired state.
