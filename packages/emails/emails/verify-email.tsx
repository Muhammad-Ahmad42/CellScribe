import { Heading, Text } from "react-email";
import { EmailButton } from "../components/email-button.tsx";
import { EmailFooter } from "../components/email-footer.tsx";
import { EmailHeader } from "../components/email-header.tsx";
import { EmailShell } from "../components/email-shell.tsx";
import { verifyEmailFixtures } from "../fixtures/verify-email.ts";
import { fill, messages } from "../src/messages.ts";
import type { EmailTemplate } from "../src/render-email.tsx";

export interface VerifyEmailProps {
  email: string;
  link: string;
  linkLifetime: number;
  hasLogo?: boolean;
}

const copy = messages.verifyEmail;
const frame = messages.frame;

export function verifyEmailCopy(props: VerifyEmailProps) {
  const values = { email: props.email, hours: Math.round(props.linkLifetime / 60) };
  return {
    subject: copy.subject,
    preheader: fill(copy.preheader, values),
    heading: copy.heading,
    paragraphs: [fill(copy.intro, values), fill(copy.lifetime, values)],
    why: copy.why,
  };
}

export function VerifyEmail(props: VerifyEmailProps) {
  const text = verifyEmailCopy(props);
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

VerifyEmail.PreviewProps = verifyEmailFixtures.default;

export const verifyEmailTemplate: EmailTemplate<VerifyEmailProps> = {
  Component: VerifyEmail,
  subject: (props) => verifyEmailCopy(props).subject,
  preheader: (props) => verifyEmailCopy(props).preheader,
};

export default VerifyEmail;
// M2 verify email: the address to confirm, the link's lifetime and the link that confirms it.
