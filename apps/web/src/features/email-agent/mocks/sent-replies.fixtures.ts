import { MEMBER } from "@/lib/session/mocks/mock-directory";

import type { SentReply } from "../schemas/sent-reply-schema";
import { sentRepliesCsv } from "./sent-replies-csv";

type Release = SentReply["release"];

const CARE_LEAD = {
  id: "019a6e8d-3a58-7c92-8f47-7b2f5d9c6a83",
  name: "Care lead",
};
const RAN = {
  id: "019a6e8e-4b69-7da3-9a58-8c3a6e0d7b94",
  name: "RAN optimisation",
};
const YOU = { id: MEMBER.id, name: MEMBER.display_name };

const SEED_COUNT = 56;
const HOUR_MS = 3_600_000;
const LAST = Date.parse("2026-11-17T21:10:00Z");
const STEP_MS = 11 * HOUR_MS + 17 * 60_000;

const ids = (n: number) =>
  `019a8d00-0000-7000-8000-${String(n).padStart(12, "0")}`;

type Template = Pick<
  SentReply,
  "subject" | "thread_subject" | "kind" | "recipients"
> & {
  release: Release;
  approver: SentReply["approver"];
};

const OPT = [{ kind: "list", label: "Optimisation team", count: 6 }] as const;
const NOC = [
  { kind: "person", label: "noc.shift@operator.example", count: 1 },
] as const;
const CARE = [
  { kind: "person", label: "c***@customer.example", count: 1 },
] as const;

const TEMPLATES: readonly Template[] = [
  {
    subject: "Re: Daily KPI report, North region",
    thread_subject: "Daily KPI report, North region",
    kind: "reply",
    recipients: [...OPT],
    release: "on_its_own",
    approver: null,
  },
  {
    subject: "Re: Accessibility on the north cluster since Friday",
    thread_subject: "Accessibility on the north cluster since Friday",
    kind: "reply",
    recipients: [...NOC],
    release: "approved",
    approver: RAN,
  },
  {
    subject: "Re: Fwd: Calls drop in the evening",
    thread_subject: "Fwd: Calls drop in the evening",
    kind: "complaint_reply",
    recipients: [...CARE],
    release: "approved",
    approver: CARE_LEAD,
  },
  {
    subject: "Re: Call drop rate on NR_0412_1, last 3 days",
    thread_subject: "Call drop rate on NR_0412_1, last 3 days",
    kind: "reply",
    recipients: [...NOC],
    release: "edited_and_approved",
    approver: YOU,
  },
  {
    subject: "Re: Daily KPI report, North region",
    thread_subject: "Daily KPI report, North region",
    kind: "reply",
    recipients: [...OPT],
    release: "on_its_own",
    approver: null,
  },
];

const FIXED: readonly SentReply[] = [
  {
    ...TEMPLATES[0]!,
    id: ids(1),
    sent_at: "2026-11-18T03:41:00Z",
    email_id: ids(1001),
  },
  {
    id: ids(2),
    subject: "Re: South region analysis request",
    thread_subject: "South region analysis request",
    kind: "reply",
    recipients: [...NOC],
    release: "approved",
    approver: YOU,
    sent_at: "2026-11-18T04:41:00Z",
    email_id: ids(1002),
  },
  {
    ...TEMPLATES[2]!,
    id: ids(3),
    sent_at: "2026-11-18T02:20:00Z",
    email_id: ids(1003),
  },
  {
    ...TEMPLATES[3]!,
    id: ids(4),
    approver: RAN,
    sent_at: "2026-11-18T01:05:00Z",
    email_id: ids(1004),
  },
  {
    id: ids(5),
    subject: "Re: Information request on service quality",
    thread_subject: "Information request on service quality",
    kind: "external_reply",
    recipients: [{ kind: "list", label: "Regulator desk", count: 3 }],
    release: "approved",
    approver: CARE_LEAD,
    sent_at: "2026-11-17T22:30:00Z",
    email_id: ids(1005),
  },
];

const generated = (n: number): SentReply => {
  const template = TEMPLATES[n % TEMPLATES.length]!;
  const at = new Date(LAST - n * STEP_MS).toISOString().slice(0, 19) + "Z";
  return {
    ...template,
    id: ids(100 + n),
    sent_at: at,
    email_id: ids(2000 + n),
  };
};

const list: readonly SentReply[] = [
  ...FIXED,
  ...Array.from({ length: SEED_COUNT }, (_, n) => generated(n)),
].toSorted((a, b) => Date.parse(b.sent_at) - Date.parse(a.sent_at));

export const sentRepliesFixtures = {
  list,
  listEmpty: [] as readonly SentReply[],
  listStale: { last_file_at: "2026-11-17T03:12:00Z", usual_at: "06:00" },
  exportCsv: sentRepliesCsv(list.slice(0, 2)),
} as const;
// Mock only: 61 sent replies of North region, five fixed (F6 §6), the stale mark and a CSV sample.
