import { Heading, Section, Text } from "react-email";
import { EmailButton } from "../components/email-button.tsx";
import { EmailFooter } from "../components/email-footer.tsx";
import { EmailHeader } from "../components/email-header.tsx";
import { EmailIssueList } from "../components/email-issue-list.tsx";
import { EmailNotice } from "../components/email-notice.tsx";
import { EmailShell } from "../components/email-shell.tsx";
import { FactTable } from "../components/fact-table.tsx";
import { scheduledReportFixtures } from "../fixtures/scheduled-report.ts";
import { messages } from "../src/messages.ts";
import type { EmailTemplate } from "../src/render-email.tsx";
import { scheduledReportCopy } from "../src/scheduled-report-copy.ts";
import { scheduledReportFacts } from "../src/scheduled-report-facts.ts";
import type { ScheduledReportEmailProps } from "../src/scheduled-report-types.ts";

const copy = messages.scheduledReport;
const frame = messages.frame;
const metaLine = "m-0 mt-4 text-meta text-text-muted break-words";

type Copy = ReturnType<typeof scheduledReportCopy>;

function renderTopIssues(text: Copy) {
  if (text.issues.length === 0) return null;
  return (
    <Section data-text-block="true" className="mt-6">
      <Heading as="h2" className="m-0 text-section-heading text-text">
        {copy.topIssues}
      </Heading>
      <EmailIssueList issues={text.issues} />
      {text.showing === undefined ? null : (
        <Text data-text-line="true" className="m-0 mt-2 text-meta text-text-muted">
          {text.showing}
        </Text>
      )}
    </Section>
  );
}

function renderFooter(props: ScheduledReportEmailProps, text: Copy) {
  const preferences = { text: frame.preferences, linkLabel: frame.preferencesLink, href: props.links.preferences };
  return (
    <EmailFooter
      variant="standard"
      why={text.why}
      scopeLine={text.scope}
      {...(props.recipient.member ? { preferences } : { stopLine: text.notMember })}
      repliesLine={frame.repliesNotRead}
      sentBy={frame.sentBy}
    />
  );
}

export function ScheduledReportEmail(props: ScheduledReportEmailProps) {
  const text = scheduledReportCopy(props);
  return (
    <EmailShell variant="standard" title={text.subject} preheader={text.preheader}>
      <EmailHeader variant="workspace" name={props.branding.displayName} hasLogo={props.branding.hasLogo} />
      <Heading as="h1" className="m-0 mt-2 text-page-title text-text break-words">
        {text.heading}
      </Heading>
      <Text className="m-0 mt-4 text-prose text-text break-words">{text.summary}</Text>
      {text.notice === undefined ? null : <EmailNotice tone="warning" word={copy.noticeWord} lead={copy.noticeLead} body={text.notice} />}
      {renderTopIssues(text)}
      <FactTable rows={scheduledReportFacts(props)} numeric zoneLine={text.zoneLine} />
      <EmailButton href={props.links.report} label={copy.action} copyLinkLabel={frame.copyLink} />
      <Section data-text-block="true">
        <Text data-text-line="true" className={metaLine}>
          {text.schedule}
        </Text>
      </Section>
      {renderFooter(props, text)}
    </EmailShell>
  );
}

ScheduledReportEmail.PreviewProps = scheduledReportFixtures.daily;

export const scheduledReportTemplate: EmailTemplate<ScheduledReportEmailProps> = {
  Component: ScheduledReportEmail,
  subject: (props) => scheduledReportCopy(props).subject,
  preheader: (props) => scheduledReportCopy(props).preheader,
};

export type { ScheduledReportEmailProps };
export default ScheduledReportEmail;
// M4 scheduled report email: the report's counts, top issues and facts, partial data, the files and the link to open it.
