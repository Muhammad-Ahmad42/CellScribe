import { Heading, Text } from "react-email";
import { EmailButton } from "../components/email-button.tsx";
import { EmailFooter } from "../components/email-footer.tsx";
import { EmailHeader } from "../components/email-header.tsx";
import { EmailShell } from "../components/email-shell.tsx";
import { passwordResetFixtures } from "../fixtures/password-reset.ts";
import { fill, messages } from "../src/messages.ts";
import type { EmailTemplate } from "../src/render-email.tsx";

export interface PasswordResetEmailProps {
  email: string;
  link: string;
  linkLifetime: number;
  hasLogo?: boolean;
}

const copy = messages.passwordReset;
const frame = messages.frame;

export function passwordResetCopy(props: PasswordResetEmailProps) {
  const values = { email: props.email, minutes: props.linkLifetime };
  return {
    subject: copy.subject,
    preheader: fill(copy.preheader, values),
    heading: copy.heading,
    paragraphs: [fill(copy.intro, values), fill(copy.lifetime, values)],
    why: copy.why,
  };
}

export function PasswordResetEmail(props: PasswordResetEmailProps) {
  const text = passwordResetCopy(props);
  return (
    <EmailShell variant="standard" title={text.subject} preheader={text.preheader}>
      <EmailHeader variant="cellscribe" name={frame.brand} hasLogo={props.hasLogo} />
      <Heading as="h1" className="m-0 mt-2 text-page-title text-text break-words">
        {text.heading}
      </Heading>
      {text.paragraphs.map((paragraph) => (
        <Text key={paragraph} className="m-0 mt-4 text-prose text-text break-words">
          {paragraph}
        </Text>
      ))}
      <EmailButton href={props.link} label={copy.action} copyLinkLabel={frame.copyLink} />
      <EmailFooter variant="standard" why={text.why} repliesLine={frame.repliesNotRead} sentBy={frame.sentBy} />
    </EmailShell>
  );
}

PasswordResetEmail.PreviewProps = passwordResetFixtures.default;

export const passwordResetTemplate: EmailTemplate<PasswordResetEmailProps> = {
  Component: PasswordResetEmail,
  subject: (props) => passwordResetCopy(props).subject,
  preheader: (props) => passwordResetCopy(props).preheader,
};

export default PasswordResetEmail;
// M3 password reset email: the account address, the link's lifetime, the sessions it ends and the link to set a new password.
