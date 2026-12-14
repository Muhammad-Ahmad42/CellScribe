import type { OutgoingMessage } from "../schemas/outgoing-schema";

export const REGULATOR_APPROVAL_ID = "019a8d13-5b6c-7d7e-8f80-a1b2c3d4e5f5";
export const PACK_APPROVAL_ID = "019a8d15-6c7d-7e8f-90a1-b2c3d4e5f607";
export const REGULATOR_HASH =
  "sha256:b04f77f605ec755626a28950534d2454de23e2e559468ae5017c03df5ed67385";
export const PACK_HASH =
  "sha256:44810829c71943396b1e766e276e4d519d46ad68ab98b462973a435e155299b4";
export const CHANGED_HASH =
  "sha256:df716cad201884cbe0c7db8a2faa7581fc4806a72dea6da4f446432251621296";

const DESK = {
  label: "quality.desk@regulator.example",
  address: "quality.desk@regulator.example",
  list_id: null,
  member_count: null,
  external: true,
};

const OPERATIONS = {
  label: "North region operations team",
  address: null,
  list_id: "019a6f50-8d32-7e4f-9a5b-2c3d4e5f6a70",
  member_count: null,
  external: false,
};

const SHEET = {
  name: "North_week46_availability.xlsx",
  size_bytes: 188416,
  media_type:
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

const CELLS = [
  "NR_0174_1 at 97.8%: a power outage on 12 Nov, restored the same day",
  "NR_0233_2 at 98.4%: planned maintenance on 13 Nov",
  "NR_0390_3 at 98.9%: the cause is still being investigated",
];

const OPENING =
  "For week 46 (9 to 15 Nov), service availability in the North region was 99.31%, above the 99.0% target. The dropped-call rate was 0.62%.";

const htmlOf = (lines: readonly string[]) =>
  `<p>Dear Service Quality Desk,</p><p>${OPENING}</p><p>3 cells were below the availability target during the week:</p><ul>${lines
    .map((line) => `<li>${line}</li>`)
    .join("")}</ul><p>Kind regards,<br>North region network operations</p>`;

const textOf = (lines: readonly string[]) =>
  `Dear Service Quality Desk, ${OPENING} 3 cells were below the availability target during the week: ${lines.join("; ")}. Kind regards, North region network operations`;

const regulatorDesk: OutgoingMessage = {
  approval_id: REGULATOR_APPROVAL_ID,
  subject_type: "external_reply",
  to: [DESK],
  cc: [OPERATIONS],
  subject: "Re: North region: service availability for week 46",
  body: { html: htmlOf(CELLS), text: textOf(CELLS) },
  attachments: [SHEET],
  number_check: { matched: 6, total: 6 },
  content_hash: REGULATOR_HASH,
};

const MANY = Array.from(
  { length: 24 },
  (_, index) =>
    `NR_${String(400 + index).padStart(4, "0")}_1 at 98.${index % 10}%: under review`,
);

const longBody: OutgoingMessage = {
  ...regulatorDesk,
  body: { html: htmlOf(MANY), text: textOf(MANY) },
};

const withPack: OutgoingMessage = {
  ...regulatorDesk,
  approval_id: PACK_APPROVAL_ID,
  subject_type: "compliance_pack",
  subject: "Compliance pack: North region, week 46",
  body: {
    html: "<p>Availability for the North region was 99.3% in week 46, above the 99.0% target. Three cells pulled the average down; the attached pack lists them with their outage hours.</p>",
    text: "Availability for the North region was 99.3% in week 46, above the 99.0% target. Three cells pulled the average down; the attached pack lists them with their outage hours.",
  },
  to: [
    {
      label: "Regulator desk",
      address: null,
      list_id: "019a6f50-8d32-7e4f-9a5b-2c3d4e5f6a71",
      member_count: 2,
      external: true,
    },
  ],
  cc: [{ ...OPERATIONS, label: "Optimisation team" }],
  attachments: [
    {
      name: "Compliance_pack_wk46.pdf",
      size_bytes: 1153434,
      media_type: "application/pdf",
    },
  ],
  number_check: { matched: 3, total: 3 },
  content_hash: PACK_HASH,
};

export const outgoingFixtures = {
  regulatorDesk,
  changed: { ...regulatorDesk, content_hash: CHANGED_HASH },
  figureHeld: { ...regulatorDesk, number_check: { matched: 5, total: 6 } },
  longBody,
  noAttachments: { ...regulatorDesk, attachments: [] },
  withPack,
} satisfies Record<string, OutgoingMessage>;
// Mock only: the message O6 shows for the regulator desk reply and the other forms of it, as the contract example has them.
