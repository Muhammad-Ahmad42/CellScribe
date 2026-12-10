import type {
  ApproverCandidate,
  ApproverGroup,
  Approvers,
} from "../schemas/approvers-schema";

const OMER = {
  id: "019a6e8c-52e3-7b7d-9f26-0d4a3c8e5b71",
  name: "Omer Farooq",
};
const AYESHA = {
  id: "019a6e8c-52e3-7b7d-9f26-0d4a3c8e5b72",
  name: "Ayesha Example",
};
const AZIZ = {
  id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a60",
  name: "Muhammad Aziz",
};
const NADIA = {
  id: "019a6e8c-52e3-7b7d-9f26-0d4a3c8e5b73",
  name: "Nadia Example",
};
const SAM = { id: "019a6e8b-63f4-7c8e-8037-be5a4d9f6c82", name: "Sam Example" };

const REVIEWERS_AND_MANAGERS =
  "With nobody named, reviewers and managers approve.";

const group = (
  subject_type: ApproverGroup["subject_type"],
  label: string,
  default_label: string,
  people: ApproverGroup["people"],
  editable = true,
): ApproverGroup => ({ subject_type, label, default_label, people, editable });

function groups(named: boolean): ApproverGroup[] {
  const only = <T>(people: T[]) => (named ? people : []);
  return [
    group(
      "note",
      "Notes on critical and major issues",
      REVIEWERS_AND_MANAGERS,
      only([OMER]),
    ),
    group(
      "reply",
      "Replies held for review",
      REVIEWERS_AND_MANAGERS,
      only([OMER]),
    ),
    group(
      "complaint_reply",
      "Complaint replies",
      "With nobody named, managers approve.",
      only([AYESHA]),
    ),
    group(
      "report",
      "Reports held for approval",
      REVIEWERS_AND_MANAGERS,
      only([AZIZ]),
    ),
    group(
      "recipient_list_change",
      "Recipient list changes",
      "Another workspace admin, never the one who proposed it",
      [],
      false,
    ),
  ];
}

const northRegion: Approvers = {
  groups: groups(true),
  complaint_assignees: [NADIA, SAM],
  version: 3,
  allowed_actions: ["edit"],
  withheld_actions: [],
};

const candidate = (
  person: { id: string; name: string },
  role_label: string,
): ApproverCandidate => ({ user_id: person.id, name: person.name, role_label });

const deciders = [
  candidate(AYESHA, "Manager"),
  candidate(AZIZ, "Manager"),
  candidate(OMER, "Reviewer"),
];

export const approversFixtures = {
  northRegion,
  nobodyNamed: {
    ...northRegion,
    groups: groups(false),
    complaint_assignees: [],
  },
  candidates: {
    note: deciders,
    reply: deciders,
    complaint_reply: [candidate(AYESHA, "Manager"), candidate(AZIZ, "Manager")],
    report: deciders,
    complaint_assignee: [
      candidate(NADIA, "Care agent"),
      candidate(SAM, "Care agent"),
    ],
  } as Readonly<Record<string, ApproverCandidate[]>>,
  refusedFor: { subject: "complaint_reply", person: OMER },
};
// Mock only: North region's approvers (J10 §6): one person per type, the care agents in turn, nobody named, and who may be named.
