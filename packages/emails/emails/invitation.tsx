import { Heading, Text } from "react-email";
import { EmailButton } from "../components/email-button.tsx";
import { EmailFooter } from "../components/email-footer.tsx";
import { EmailHeader } from "../components/email-header.tsx";
import { EmailShell } from "../components/email-shell.tsx";
import { FactTable } from "../components/fact-table.tsx";
import { invitationFixtures } from "../fixtures/invitation.ts";
import { formatDate, formatDateTime, utcOffset } from "../src/format.ts";
import { fill, messages } from "../src/messages.ts";
import type { EmailTemplate } from "../src/render-email.tsx";

export type InvitationVariant = "invited" | "sent_again" | "first_org_admin";

export interface InvitationEmailProps {
  variant: InvitationVariant;
  recipientEmail: string;
  inviterName: string | null;
  workspace: { name: string; timeZone: string } | null;
  organisationName: string;
  role: string | null;
  expiresAt: string;
  lifetimeDays: number;
  link: string;
}

const copy = messages.invitation;
const frame = messages.frame;

function copySet(variant: InvitationVariant) {
  if (variant === "sent_again") return { ...copy.invited, ...copy.sentAgain };
  if (variant === "first_org_admin") return { ...copy.invited, ...copy.firstOrgAdmin };
  return copy.invited;
}

export function invitationCopy(props: InvitationEmailProps) {
  const zone = props.workspace?.timeZone ?? "UTC";
  const values = {
    inviter: props.inviterName ?? "",
    workspace: props.workspace?.name ?? "",
    role: props.role ?? "",
    organisation: props.organisationName,
    email: props.recipientEmail,
    days: props.lifetimeDays,
    expiryDate: formatDate(props.expiresAt, zone),
  };
  const set = copySet(props.variant);
  const scope = props.workspace === null ? fill(frame.organisationLine, { name: props.organisationName }) : fill(frame.workspaceLine, { name: props.workspace.name });
  return {
    subject: fill(set.subject, values),
    preheader: fill(set.preheader, values),
    heading: fill(set.heading, values),
    paragraphs: [fill(set.intro, values), fill(set.rules, values)],
    expires: formatDateTime(props.expiresAt, zone),
    zoneLine: fill(frame.timesIn, { zone, offset: utcOffset(props.expiresAt, zone) }),
    why: fill(set.why, values),
    scope,
  };
}

export function InvitationEmail(props: InvitationEmailProps) {
  const text = invitationCopy(props);
  const facts = [
    { label: copy.organisationLabel, value: props.organisationName },
    { label: copy.expiresLabel, value: text.expires },
  ];
  return (
    <EmailShell variant="standard" title={text.subject} preheader={text.preheader}>
      <EmailHeader variant="cellscribe" name={frame.brand} />
      <Heading as="h1" className="m-0 mt-2 text-page-title text-text break-words">
        {text.heading}
      </Heading>
      {text.paragraphs.map((paragraph) => (
        <Text key={paragraph} className="m-0 mt-4 text-prose text-text break-words">
          {paragraph}
        </Text>
      ))}
      <FactTable rows={facts} zoneLine={text.zoneLine} />
      <EmailButton href={props.link} label={copy.action} copyLinkLabel={frame.copyLink} />
      <EmailFooter variant="standard" why={text.why} scopeLine={text.scope} repliesLine={frame.repliesNotRead} sentBy={frame.sentBy} />
    </EmailShell>
  );
}

InvitationEmail.PreviewProps = invitationFixtures.invited;

export const invitationTemplate: EmailTemplate<InvitationEmailProps> = {
  Component: InvitationEmail,
  subject: (props) => invitationCopy(props).subject,
  preheader: (props) => invitationCopy(props).preheader,
};

export default InvitationEmail;
// M1 invitation email: who invited the person, to which workspace and role, the expiry and the link to join.
