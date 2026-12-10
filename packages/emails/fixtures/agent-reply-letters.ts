import type { AgentReplyProps } from "../src/agent-reply-types.ts";

const base = {
  workspaceId: "ws-north",
  workspaceName: "North region",
  why: "sender",
  listName: null,
  attachments: [],
} as const;

const app = "https://app.cellscribe.example/w/ws-north";
const signOff = { kind: "paragraph", text: "Kind regards,\nNorth region network operations" } as const;

export const analysisRequest: AgentReplyProps = {
  ...base,
  kind: "analysis_request",
  subject: "NR_0412_2: why did PSCell change success drop?",
  link: `${app}/email-agent/emails/eml-0702`,
  analysis: {
    findings: [
      {
        kind: "list",
        items: [
          "PSCell change success on NR_0412_2 fell to 51.5% on 17 Nov, well below its normal 74.5%: 4,812 failed of 9,930 attempts.",
          "X2 setup success fell to 90.2% on the same day.",
          "22 other cells in episode R-12 show the same drop, so the shared transport link is the likely cause, not the radio.",
        ],
      },
    ],
    likelyCause: "Transport · X2 link degraded",
    confidence: "High · 82%",
    action: "Check the X2 transport link shared by episode R-12",
    chart: {
      contentId: "analysis-chart",
      description:
        "PSCell change success on NR_0412_2, 4 to 17 Nov, against its normal of 71.8 to 77.2%. It stayed between 73.9% and 75.6% until 15 Nov, then fell to 63.8% on 16 Nov and 51.5% on 17 Nov.",
    },
    dataUsed: ["Daily KPI file, 17 Nov", "this cell's normal"],
    notChecked: ["Busy hour: no hourly data in this file", "alarms: no alarm log loaded", "transport counters from the backhaul team"],
  },
};

export const complaintHarbourRoad: AgentReplyProps = {
  ...base,
  kind: "complaint",
  subject: "Fwd: Complaint, slow mobile data",
  link: `${app}/email-agent/complaints?complaint=cmp-harbour-road`,
  letter: [
    { kind: "paragraph", text: "Hello," },
    {
      kind: "paragraph",
      text: "We checked the network serving Harbour Road, Old Town for 15 to 17 Nov. Of the 2 cells serving the area, NR_0412_2 has been working below its normal level since Sunday, which can make mobile data slow. It is on today's report for our engineers.",
    },
    { kind: "paragraph", text: "We can't confirm the evening pattern yet, because we only have daily figures for these cells." },
    signOff,
  ],
};

export const complaintHillPark: AgentReplyProps = {
  ...complaintHarbourRoad,
  subject: "Fwd: Complaint, no signal at Hill Park",
  link: `${app}/email-agent/complaints?complaint=cmp-hill-park`,
  letter: [
    { kind: "paragraph", text: "Hello," },
    {
      kind: "paragraph",
      text: "We checked the network serving Hill Park for 16 and 17 Nov. One of the 3 cells serving the area, NR_0233_2, was off the air during a power outage on 17 Nov and has worked normally since it was restored.",
    },
    { kind: "paragraph", text: "If the signal is still weak, reply to this email with the time and place, and our engineers will look again." },
    signOff,
  ],
};

export const unsafeDraft: AgentReplyProps = {
  ...complaintHarbourRoad,
  subject: "Fwd: Complaint, <b>urgent</b>",
  link: `${app}/email-agent/complaints?complaint=cmp-unsafe`,
  letter: [
    { kind: "heading", text: "Update <b>now</b>" },
    { kind: "paragraph", text: 'Hello <script>alert("x")</script>, see https://outside.example/login?next=1 for <b>details</b>.' },
    { kind: "list", items: ["<img src=x onerror=alert(1)> first", "visit www.outside.example today"] },
    { kind: "link", label: "Click here", href: "https://outside.example/phish" },
  ],
};

export const regulatorDesk: AgentReplyProps = {
  ...base,
  kind: "external",
  subject: "North region: service availability for week 46",
  attachments: [{ name: "North_week46_availability.xlsx", bytes: 188_416, mediaType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }],
  letter: [
    { kind: "paragraph", text: "Dear Service Quality Desk," },
    {
      kind: "paragraph",
      text: "For week 46 (9 to 15 Nov), service availability in the North region was 99.31%, above the 99.0% target. The dropped-call rate was 0.62%.",
    },
    { kind: "paragraph", text: "3 cells were below the availability target during the week:" },
    {
      kind: "list",
      items: [
        "NR_0174_1 at 97.8%: a power outage on 12 Nov, restored the same day",
        "NR_0233_2 at 98.4%: planned maintenance on 13 Nov",
        "NR_0390_3 at 98.9%: the cause is still being investigated",
      ],
    },
    { kind: "paragraph", text: "The cell-by-cell table is attached." },
    signOff,
  ],
};
// M6 agent reply fixtures for drafted letters: the analysis request, two complaint replies, the unsafe draft and the V1 external reply.
