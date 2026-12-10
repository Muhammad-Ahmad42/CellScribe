import { Heading, Text } from "react-email";
import { EmailButton } from "../components/email-button.tsx";
import { EmailFooter } from "../components/email-footer.tsx";
import { EmailHeader } from "../components/email-header.tsx";
import { EmailShell } from "../components/email-shell.tsx";
import { FactTable } from "../components/fact-table.tsx";
import { serviceAlertFixtures } from "../fixtures/service-alert.ts";
import { utcOffset } from "../src/format.ts";
import { fill, messages } from "../src/messages.ts";
import type { EmailTemplate } from "../src/render-email.tsx";
import { alertPart, type ServiceAlert, type ServiceAlertAudience } from "../src/service-alert-parts.ts";

export type { RejectedRow, ServiceAlert, ServiceAlertAudience } from "../src/service-alert-parts.ts";

export interface ServiceAlertEmailProps {
  audience: ServiceAlertAudience;
  alert: ServiceAlert;
  branding: { displayName: string; hasLogo: boolean };
  workspace: { id: string; name: string; timeZone: string } | null;
  organisation: { id: string; name: string };
  sentAt: string;
  href: string;
}

const frame = messages.frame;

export function serviceAlertCopy(props: ServiceAlertEmailProps) {
  const organisationScope = props.alert.kind === "licence_expiring" || props.workspace === null;
  const zone = organisationScope ? "UTC" : props.workspace?.timeZone ?? "UTC";
  const workspace = props.workspace?.name ?? "";
  const part = alertPart(props.alert, { audience: props.audience, workspace, organisation: props.organisation.name, zone });
  const values = { workspace, organisation: props.organisation.name };
  return {
    ...part,
    organisationScope,
    zoneLine: organisationScope ? frame.datesInUtc : fill(frame.timesIn, { zone, offset: utcOffset(props.sentAt, zone) }),
    why: fill(messages.serviceAlert.why[props.audience], values),
    scope: organisationScope ? fill(frame.organisationLine, { name: props.organisation.name }) : fill(frame.workspaceLine, { name: workspace }),
  };
}

function renderHeader(props: ServiceAlertEmailProps, organisationScope: boolean) {
  if (organisationScope) return <EmailHeader variant="cellscribe" name={frame.brand} />;
  return <EmailHeader variant="workspace" name={props.branding.displayName} hasLogo={props.branding.hasLogo} />;
}

export function ServiceAlertEmail(props: ServiceAlertEmailProps) {
  const text = serviceAlertCopy(props);
  return (
    <EmailShell variant="standard" title={text.subject} preheader={text.preheader}>
      {renderHeader(props, text.organisationScope)}
      <Heading as="h1" className="m-0 mt-2 text-page-title text-text break-words">
        {text.heading}
      </Heading>
      {text.paragraphs.map((paragraph) => (
        <Text key={paragraph} className="m-0 mt-4 text-prose text-text break-words">
          {paragraph}
        </Text>
      ))}
      <FactTable rows={text.facts} numeric moreLine={text.rest} zoneLine={text.zoneLine} />
      <EmailButton href={props.href} label={text.action} copyLinkLabel={frame.copyLink} />
      <EmailFooter variant="standard" why={text.why} scopeLine={text.scope} repliesLine={frame.repliesNotRead} sentBy={frame.sentBy} />
    </EmailShell>
  );
}

ServiceAlertEmail.PreviewProps = serviceAlertFixtures.reportLate;

export const serviceAlertTemplate: EmailTemplate<ServiceAlertEmailProps> = {
  Component: ServiceAlertEmail,
  subject: (props) => serviceAlertCopy(props).subject,
  preheader: (props) => serviceAlertCopy(props).preheader,
};

export default ServiceAlertEmail;
// M10 service alert email: one kind of service problem for the people who can act, with its facts and first action.
