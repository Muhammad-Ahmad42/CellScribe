import type { FactRow } from "../components/fact-table.tsx";
import type { EmailNoticeProps } from "../components/email-notice.tsx";
import { formatDateTime, utcOffset } from "./format.ts";
import { fill, messages } from "./messages.ts";

export type QuarantineReason = keyof typeof messages.quarantineNotice.reasons;

export interface HeldEmail {
  id: string;
  fromAddress: string;
  authentication: "passed" | "failed" | "not_checked";
  receivedAt: string;
  reasons: readonly QuarantineReason[];
  heldAt: "gate" | "sorting";
  attachments: { count: number; infected: number };
}

export interface HeldRow {
  receivedAt: string;
  fromAddress: string;
  reason: QuarantineReason;
}

export interface QuarantineDigest {
  lastNoticeAt: string;
  heldCount: number;
  infectedCount: number;
  byReason: readonly { reason: QuarantineReason; count: number }[];
  latest: readonly HeldRow[];
}

interface QuarantineBase {
  brand: { name: string; hasLogo: boolean };
  workspace: { id: string; name: string; timeZone: string };
  sentAt: string;
  quarantineLink: string;
  preferencesLink: string;
}

export type QuarantineNoticeEmailProps = QuarantineBase & ({ variant: "notice"; email: HeldEmail } | { variant: "digest"; digest: QuarantineDigest });

const copy = messages.quarantineNotice;
const LATEST_LIMIT = 10;
const NOTICE_REASONS: readonly QuarantineReason[] = ["authentication_failed", "infected", "unknown_type"];

export function timeOnly(iso: string, zone: string): string {
  return formatDateTime(iso, zone).split(" · ")[1] ?? "";
}

export function reasonWord(reason: QuarantineReason): string {
  return copy.reasons[reason].word;
}

export function zoneLine(props: QuarantineNoticeEmailProps): string {
  const zone = props.workspace.timeZone;
  return fill(messages.frame.timesIn, { zone, offset: utcOffset(props.sentAt, zone) });
}

function attachmentsText({ count, infected }: HeldEmail["attachments"]): string {
  if (count === 0) return copy.attachments.none;
  if (infected > 0) return fill(copy.attachments.infected, { count, infected });
  return String(count);
}

export function noticeOf(email: HeldEmail): EmailNoticeProps | null {
  if (email.reasons.includes("infected")) return { tone: "critical", ...copy.notices.infected };
  if (email.authentication === "failed") return { tone: "warning", ...copy.notices.authentication };
  return null;
}

export function noticeFacts(email: HeldEmail, zone: string): FactRow[] {
  const labels = copy.labels;
  return [
    { label: email.authentication === "failed" ? labels.fromNotVerified : labels.from, value: email.fromAddress },
    { label: labels.received, value: formatDateTime(email.receivedAt, zone) },
    { label: labels.why, value: email.reasons.map(reasonWord).join(" · ") },
    { label: labels.attachments, value: attachmentsText(email.attachments) },
    { label: labels.held, value: copy.heldAt[email.heldAt] },
  ];
}

export function noticeCopy(props: QuarantineNoticeEmailProps & { variant: "notice" }) {
  const { email, workspace } = props;
  const infected = email.reasons.includes("infected");
  const time = timeOnly(email.receivedAt, workspace.timeZone);
  const first = email.reasons[0];
  const sentences = email.reasons.filter((reason) => !NOTICE_REASONS.includes(reason)).map((reason) => copy.reasons[reason].sentence);
  const intro = email.heldAt === "sorting" ? copy.sorting.intro : copy.held.intro;
  return {
    subject: fill(infected ? copy.infected.subject : copy.held.subject, { workspace: workspace.name }),
    preheader: infected ? fill(copy.infected.preheader, { time }) : fill(copy.held.preheader, { reason: first === undefined ? "" : reasonWord(first), time }),
    heading: infected ? copy.infected.heading : copy.held.heading,
    paragraphs: [fill(intro, { workspace: workspace.name }), ...sentences, copy.notTextShown],
  };
}

export function digestRows(props: QuarantineNoticeEmailProps & { variant: "digest" }) {
  const { digest, workspace } = props;
  const byReason = [...digest.byReason].sort((a, b) => b.count - a.count).map(({ reason, count }) => ({ label: reasonWord(reason), value: String(count) }));
  const shown = digest.latest.slice(0, LATEST_LIMIT);
  const latest = shown.map((row) => ({
    label: timeOnly(row.receivedAt, workspace.timeZone),
    value: fill(copy.digest.latestRow, { address: row.fromAddress, reason: reasonWord(row.reason) }),
  }));
  const more = digest.heldCount - shown.length;
  return { byReason, latest, more: more > 0 ? fill(copy.digest.more, { count: more }) : null };
}

export function digestCopy(props: QuarantineNoticeEmailProps & { variant: "digest" }) {
  const { digest, workspace } = props;
  const zone = workspace.timeZone;
  const one = digest.heldCount === 1;
  const values = { count: digest.heldCount, workspace: workspace.name, time: timeOnly(digest.lastNoticeAt, zone) };
  const infected = digest.infectedCount === 0 ? [] : [fill(digest.infectedCount === 1 ? copy.digest.infectedOne : copy.digest.infectedOther, { count: digest.infectedCount })];
  return {
    subject: fill(one ? copy.digest.subjectOne : copy.digest.subjectOther, values),
    preheader: fill(copy.digest.preheader, { from: values.time, to: timeOnly(props.sentAt, zone) }),
    heading: fill(one ? copy.digest.headingOne : copy.digest.headingOther, values),
    paragraphs: [fill(one ? copy.digest.introOne : copy.digest.intro, values), copy.digest.why, ...infected],
  };
}

export function quarantineCopy(props: QuarantineNoticeEmailProps) {
  return props.variant === "notice" ? noticeCopy(props) : digestCopy(props);
}
// M9's words: the notice's subject, paragraphs, notice and facts, and the digest's counts, reasons and latest rows.
