import { Heading, Text } from "react-email";
import { DigestList } from "../components/digest-list.tsx";
import { EmailButton } from "../components/email-button.tsx";
import { EmailFooter } from "../components/email-footer.tsx";
import { EmailHeader } from "../components/email-header.tsx";
import { EmailNotice } from "../components/email-notice.tsx";
import { EmailShell } from "../components/email-shell.tsx";
import { FactTable } from "../components/fact-table.tsx";
import { quarantineNoticeFixtures } from "../fixtures/quarantine-notice.ts";
import { fill, messages } from "../src/messages.ts";
import { digestRows, noticeFacts, noticeOf, quarantineCopy, zoneLine, type HeldEmail, type QuarantineNoticeEmailProps } from "../src/quarantine-notice-copy.ts";
import type { EmailTemplate } from "../src/render-email.tsx";

export type { HeldEmail, HeldRow, QuarantineDigest, QuarantineNoticeEmailProps, QuarantineReason } from "../src/quarantine-notice-copy.ts";

const copy = messages.quarantineNotice;
const frame = messages.frame;

function renderNotice(props: QuarantineNoticeEmailProps, email: HeldEmail) {
  const notice = noticeOf(email);
  const link = `${props.quarantineLink}?email=${encodeURIComponent(email.id)}`;
  return (
    <>
      {notice === null ? null : <EmailNotice {...notice} />}
      <FactTable rows={noticeFacts(email, props.workspace.timeZone)} zoneLine={zoneLine(props)} />
      <EmailButton href={link} label={copy.action} copyLinkLabel={frame.copyLink} />
    </>
  );
}

function renderDigest(props: QuarantineNoticeEmailProps & { variant: "digest" }) {
  const rows = digestRows(props);
  return (
    <>
      <DigestList items={[{ id: "by-reason", heading: copy.digest.byReason, rows: rows.byReason }]} numeric />
      <DigestList items={[{ id: "latest", heading: copy.digest.latest, rows: rows.latest }]} />
      {rows.more === null ? null : <Text className="m-0 mt-4 text-secondary text-text-muted">{rows.more}</Text>}
      <Text data-text-line="true" className="m-0 mt-4 text-meta text-text-muted">
        {zoneLine(props)}
      </Text>
      <EmailButton href={props.quarantineLink} label={copy.digest.action} copyLinkLabel={frame.copyLink} />
    </>
  );
}

export function QuarantineNoticeEmail(props: QuarantineNoticeEmailProps) {
  const text = quarantineCopy(props);
  const preferences = { text: frame.preferences, linkLabel: frame.preferencesLink, href: props.preferencesLink };
  return (
    <EmailShell variant="standard" title={text.subject} preheader={text.preheader}>
      <EmailHeader variant="workspace" name={props.brand.name} hasLogo={props.brand.hasLogo} />
      <Heading as="h1" className="m-0 mt-2 text-page-title text-text break-words">
        {text.heading}
      </Heading>
      {text.paragraphs.map((paragraph) => (
        <Text key={paragraph} className="m-0 mt-4 text-prose text-text break-words">
          {paragraph}
        </Text>
      ))}
      {props.variant === "notice" ? renderNotice(props, props.email) : renderDigest(props)}
      <EmailFooter
        variant="standard"
        why={fill(copy.why, { workspace: props.workspace.name })}
        scopeLine={fill(frame.workspaceLine, { name: props.workspace.name })}
        preferences={preferences}
        repliesLine={frame.repliesNotRead}
        sentBy={frame.sentBy}
      />
    </EmailShell>
  );
}

QuarantineNoticeEmail.PreviewProps = quarantineNoticeFixtures.held;

export const quarantineNoticeTemplate: EmailTemplate<QuarantineNoticeEmailProps> = {
  Component: QuarantineNoticeEmail,
  subject: (props) => quarantineCopy(props).subject,
  preheader: (props) => quarantineCopy(props).preheader,
};

export default QuarantineNoticeEmail;
// M9 quarantine notice: one held email, or an hourly digest of held emails, with the reasons and never the email's content.
