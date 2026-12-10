import type { Complaint, ComplaintListItem } from "../schemas/complaint-schema";

const GROUP: Readonly<Record<Complaint["state"], number>> = {
  needs_reply: 0,
  returned: 0,
  failed: 0,
  checking: 1,
  waiting_for_approval: 2,
  sent: 3,
};

const at = (complaint: Complaint) => Date.parse(complaint.received_at);

export function orderedComplaints(items: readonly Complaint[]): Complaint[] {
  return [...items].sort((a, b) => {
    const group = GROUP[a.state] - GROUP[b.state];
    if (group) return group;
    return GROUP[a.state] === 3 ? at(b) - at(a) : at(a) - at(b);
  });
}

export function listItemOf(complaint: Complaint): ComplaintListItem {
  return {
    id: complaint.id,
    email_id: complaint.email_id,
    label: complaint.label,
    state: complaint.state,
    step: complaint.step,
    received_at: complaint.received_at,
    forwarded_by: complaint.forwarded_by,
    assignee: complaint.assignee,
    verdict: complaint.verdict,
    allowed_actions: complaint.allowed_actions,
    withheld_actions: complaint.withheld_actions,
  };
}
// Mock only: F8's order (F8 §4.1): replies to write, then checking, then waiting, then sent newest first; and a complaint as a list row.
